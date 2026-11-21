namespace PhcCatalog.Api.Catalog;

public static class CatalogEndpoints
{
    public static IEndpointRouteBuilder MapCatalogEndpoints(this IEndpointRouteBuilder app)
    {
        var catalog = app.MapGroup("/catalog").WithTags("Catalog");

        catalog.MapGet("/products", async (
                string? q,
                string? family,
                string? category,
                string? brand,
                bool? inStock,
                decimal? minPrice,
                decimal? maxPrice,
                string? sort,
                string? type,
                bool? original,
                bool? published,
                int? page,
                int? pageSize,
                ICatalogService service,
                CancellationToken ct) =>
        {
            var filter = new ProductFilter(
                Search: q,
                FamilyCode: family,
                CategoryCode: category,
                Brand: brand,
                // Default true on purpose: roughly 78% of the catalogue has no stock,
                // and a shop that opens on four empty shelves out of five reads as broken.
                InStockOnly: inStock ?? true,
                MinPrice: minPrice,
                MaxPrice: maxPrice,
                Sort: ParseSort(sort),
                ProductType: type,
                // Absent means both. It is deliberately not defaulted: in stock there are
                // 340 originals and 374 compatibles, so neither is the obvious default and
                // choosing one for the customer would hide half the shelf.
                IsOriginal: original,
                // Default true: the shop publishes what PHC's vaiwww flag marks, which is
                // exactly what the existing PHC portal shows — 134 articles in stock, all
                // of them already photographed. published=false opens the whole catalogue
                // and is how the range gets widened later, without a schema change.
                PublishedOnly: published ?? true);

            return Results.Ok(await service.GetProductsAsync(filter, page ?? 1, pageSize ?? 24, ct));
        })
            .WithName("ListProducts")
            .WithSummary("List sellable products")
            .WithDescription(
                "Active, unblocked, priced goods. Services and inactive articles never appear. "
                + "Defaults to in-stock only — pass inStock=false to browse the whole catalogue. "
                + "sort: name | price_asc | price_desc | newest. "
                + "type: a normalised product type such as TONER or TINTEIRO. "
                + "original: true for OEM cartridges, false for compatibles, omit for both. "
                + "published: defaults to true, matching the PHC portal's catalogue "
                + "(vaiwww); pass published=false for the full range.")
            .Produces<PagedDto<ProductDto>>();

        catalog.MapGet("/products/{productRef}", async (
                string productRef,
                ICatalogService service,
                CancellationToken ct) =>
            await service.GetProductAsync(productRef, ct) is { } product
                ? Results.Ok(product)
                : Results.Problem(
                    title: "Product not found",
                    detail: $"No sellable product with reference '{productRef}'.",
                    statusCode: StatusCodes.Status404NotFound))
            .WithName("GetProduct")
            .WithSummary("One product with its availability per branch")
            .Produces<ProductDetailDto>()
            .ProducesProblem(StatusCodes.Status404NotFound);

        catalog.MapGet("/products/{productRef}/availability", async (
                string productRef,
                ICatalogService service,
                CancellationToken ct) =>
            await service.GetAvailabilityAsync(productRef, ct) is { } availability
                ? Results.Ok(availability)
                : Results.Problem(
                    title: "No availability",
                    detail: $"'{productRef}' is not carried at any branch open for collection.",
                    statusCode: StatusCodes.Status404NotFound))
            .WithName("GetAvailability")
            .WithSummary("Live availability, cached for seconds not minutes")
            .Produces<IReadOnlyList<BranchAvailabilityDto>>()
            .ProducesProblem(StatusCodes.Status404NotFound);

        catalog.MapGet("/categories", async (ICatalogService service, CancellationToken ct) =>
                Results.Ok(await service.GetCategoriesAsync(ct)))
            .WithName("ListCategories")
            .WithSummary("Two-level category tree with live counts")
            .WithDescription(
                "Derived from PHC's numeric family codes: 7101 LAPTOPS rolls up to 7000 "
                + "INFORMATICA. Counts are computed per request, so a family that empties "
                + "stops being advertised.")
            .Produces<IReadOnlyList<CategoryDto>>();

        catalog.MapGet("/brands", async (ICatalogService service, CancellationToken ct) =>
                Results.Ok(await service.GetBrandsAsync(ct)))
            .WithName("ListBrands")
            .WithSummary("Brand facet with live counts")
            .WithDescription("From st.usr1, normalised — HEWLETT PACKARD and HP are one brand.")
            .Produces<IReadOnlyList<BrandDto>>();

        catalog.MapGet("/product-types", async (ICatalogService service, CancellationToken ct) =>
                Results.Ok(await service.GetProductTypesAsync(ct)))
            .WithName("ListProductTypes")
            .WithSummary("Product-type facet with live counts, most stocked first")
            .WithDescription(
                "What a customer actually shops by. Derived from the reference prefix for "
                + "consumables — OTO/PTO is a toner, OTI/PTI an ink cartridge — and from a "
                + "maintained mapping of st.usr4 otherwise. TONER and TINTEIRO hold 710 of "
                + "the 1,287 products in stock; everything else is a thin tail.")
            .Produces<IReadOnlyList<ProductTypeDto>>();

        app.MapGet("/branches", async (ICatalogService service, CancellationToken ct) =>
                Results.Ok(await service.GetBranchesAsync(ct)))
            .WithTags("Catalog")
            .WithName("ListBranches")
            .WithSummary("Branches a customer may collect from")
            .Produces<IReadOnlyList<BranchDto>>();

        app.MapGet("/health", async (ICatalogService service, ILoggerFactory loggers, CancellationToken ct) =>
        {
            try
            {
                var health = await service.GetHealthAsync(ct);
                return health.Status == "ok" ? Results.Ok(health) : Results.Json(health, statusCode: 503);
            }
            catch (Exception ex)
            {
                loggers.CreateLogger("Health").LogError(ex, "Health check could not reach the PHC database");
                return Results.Problem(
                    title: "Database unreachable",
                    detail: "The catalogue views could not be queried.",
                    statusCode: StatusCodes.Status503ServiceUnavailable);
            }
        })
            .WithTags("Operations")
            .WithName("Health")
            .WithSummary("Readiness probe — queries the catalogue view and reports latency");

        return app;
    }

    /// <summary>
    /// Unknown or missing values fall back to name order rather than erroring. A bad
    /// sort parameter in a URL someone shared should show the catalogue, not a 400.
    /// </summary>
    private static ProductSort ParseSort(string? sort) => sort?.Trim().ToLowerInvariant() switch
    {
        "price_asc" or "price" => ProductSort.PriceAscending,
        "price_desc" => ProductSort.PriceDescending,
        "newest" => ProductSort.Newest,
        _ => ProductSort.Name,
    };
}