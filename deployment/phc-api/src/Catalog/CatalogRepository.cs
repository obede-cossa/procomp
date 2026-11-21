using System.Data;
using Dapper;
using PhcCatalog.Api.Data;

namespace PhcCatalog.Api.Catalog;

public interface ICatalogRepository
{
    Task<ProductPage> GetProductsAsync(ProductFilter filter, int skip, int take, CancellationToken ct);
    Task<ProductRow?> GetProductAsync(string productRef, CancellationToken ct);
    Task<IReadOnlyList<AvailabilityRow>> GetAvailabilityAsync(string productRef, CancellationToken ct);
    Task<IReadOnlyList<BranchRow>> GetBranchesAsync(CancellationToken ct);
    Task<IReadOnlyList<CategoryRow>> GetCategoriesAsync(CancellationToken ct);
    Task<IReadOnlyList<BrandRow>> GetBrandsAsync(CancellationToken ct);
    Task<IReadOnlyList<ProductTypeRow>> GetProductTypesAsync(CancellationToken ct);
    Task<int> CountProductsAsync(CancellationToken ct);
}

/// <summary>
/// Everything the listing can be narrowed by. InStockOnly defaults to true at the
/// service layer, not here — 78% of the catalogue is unavailable, and a storefront
/// that shows it all by default looks abandoned.
/// </summary>
public sealed record ProductFilter(
    string? Search = null,
    string? FamilyCode = null,
    string? CategoryCode = null,
    string? Brand = null,
    bool InStockOnly = true,
    decimal? MinPrice = null,
    decimal? MaxPrice = null,
    ProductSort Sort = ProductSort.Name,
    string? ProductType = null,
    /* IsOriginal: true for OEM only, false for compatibles only, null for both. */
    bool? IsOriginal = null,
    /* PublishedOnly: the shop's catalogue is what PHC's vaiwww flag marks, which
       is what the existing portal publishes. False opens the whole catalogue. */
    bool PublishedOnly = true);

public sealed record ProductRow(
    string ProductRef, string Name, string? Brand, string? FamilyCode, string? FamilyName,
    string? CategoryCode, string? Unit, string? Barcode, decimal Price, decimal OriginalPrice, int DiscountPercent, bool InStock,
    string? ProductType, bool? IsOriginal, bool Published);

/// <summary>A page of rows plus how many rows the filter matched in total.</summary>
public sealed record ProductPage(IReadOnlyList<ProductRow> Rows, int Total);

/// <summary>
/// <see cref="ProductRow"/> with the window count carried on every row. Private to
/// the repository — the service sees <see cref="ProductPage"/>.
/// </summary>
internal sealed record ProductCountedRow(
    string ProductRef, string Name, string? Brand, string? FamilyCode, string? FamilyName,
    string? CategoryCode, string? Unit, string? Barcode, decimal Price, decimal OriginalPrice, int DiscountPercent, bool InStock,
    string? ProductType, bool? IsOriginal, bool Published, int TotalCount);

public sealed record AvailabilityRow(string ProductRef, string WarehouseCode, string WarehouseName, decimal AvailableUnits);
public sealed record BranchRow(string WarehouseCode, string Name, string? City);
public sealed record CategoryRow(
    string CategoryCode, string? CategoryName, string FamilyCode, string? FamilyName,
    bool IsParent, int Products, int ProductsInStock);
public sealed record BrandRow(string Brand, int Products, int ProductsInStock);
public sealed record ProductTypeRow(string ProductType, int Products, int ProductsInStock, decimal MinPrice, decimal MaxPrice);

/// <summary>
/// Every query in this class reads an ecom.* view and nothing else. If you find
/// yourself wanting to reference dbo.st here, add a column to the view instead —
/// that is what keeps a PHC upgrade from becoming an API release.
/// </summary>
public sealed class CatalogRepository(ISqlConnectionFactory connections, CampaignPricing campaign) : ICatalogRepository
{
    private const int CommandTimeoutSeconds = 10;

    private const string ProductColumns = """
                product_ref   AS ProductRef,
                name          AS Name,
                brand         AS Brand,
                family_code   AS FamilyCode,
                family_name   AS FamilyName,
                category_code AS CategoryCode,
                unit          AS Unit,
                barcode       AS Barcode,
                price         AS Price,
                original_price AS OriginalPrice,
                discount_percent AS DiscountPercent,
                in_stock      AS InStock,
                product_type  AS ProductType,
                is_original   AS IsOriginal,
                published     AS Published
        """;

    /*
      One set of predicates for every combination of filters, written once and
      shared by the page query and the count below, so the two can never drift.

      Each predicate is a "@Param IS NULL OR ..." pair, so an unused filter costs
      nothing and the plan stays cached instead of being recompiled per permutation.
    */
    private const string ProductPredicates = """
        WHERE   (@Search IS NULL
                 OR name LIKE @Search ESCAPE '\'
                 OR product_ref LIKE @Search ESCAPE '\'
                 OR brand LIKE @Search ESCAPE '\')
          AND   (@FamilyCode   IS NULL OR family_code   = @FamilyCode)
          AND   (@CategoryCode IS NULL OR category_code = @CategoryCode)
          AND   (@Brand        IS NULL OR brand         = @Brand)
          AND   (@InStockOnly  = 0     OR in_stock      = 1)
          /* PHC's own vaiwww flag, and the shop's front door. The existing PHC
             portal publishes `vaiwww = 1 AND stock > 0` — 134 articles, all of
             them photographed — and the new storefront ships with the same
             catalogue. It is a DEFAULT, not a hard filter: pass published=false
             and the whole 5,867 come back, which is how the catalogue gets
             opened up later without touching SQL again. */
          AND   (@PublishedOnly = 0    OR published     = 1)
          AND   (@MinPrice     IS NULL OR price        >= @MinPrice)
          AND   (@MaxPrice     IS NULL OR price        <= @MaxPrice)
          AND   (@ProductType  IS NULL OR product_type  = @ProductType)
          /* IsOriginal is three-valued: null means "both", and a product that is
             not a consumable has is_original NULL, so it must never match either
             side of the toggle. */
          AND   (@IsOriginal   IS NULL OR is_original   = @IsOriginal)
        """;

    /*
      The ORDER BY is a CASE ladder rather than dynamic SQL. On ~5,700 rows the
      cost is irrelevant and it keeps the query parameterised end to end.

      COUNT(*) OVER() returns how many rows the filter matched, in the same pass
      as the page. It does mean the filtered set is materialised rather than only
      the page — on a catalogue this size that is single-digit milliseconds, and
      it buys a real result count and a last page. Revisit if the view ever grows
      past a few hundred thousand rows.
    */
    private readonly string SelectProducts = $"""
        SELECT {ProductColumns},
                COUNT(*) OVER() AS TotalCount
        FROM    {campaign.ProductSource}
        {ProductPredicates}
        ORDER BY
                CASE WHEN @Sort = 1 THEN price END ASC,
                CASE WHEN @Sort = 2 THEN price END DESC,
                CASE WHEN @Sort = 3 THEN updated_at END DESC,
                name, product_ref
        OFFSET @Skip ROWS FETCH NEXT @Take ROWS ONLY;
        """;

    /// <summary>
    /// Only ever runs for a page past the end of the results, where the window
    /// count above has no row to ride on. Without it an out-of-range page and an
    /// empty result set are indistinguishable, and a caller cannot tell whether
    /// to say "nothing found" or to send the customer back to the last real page.
    /// </summary>
    private readonly string CountFilteredProducts = $"""
        SELECT  COUNT(*)
        FROM    {campaign.ProductSource}
        {ProductPredicates};
        """;

    private readonly string SelectProduct = $"""
        SELECT {ProductColumns}
        FROM    {campaign.ProductSource}
        WHERE   product_ref = @ProductRef;
        """;

    private const string SelectAvailability = """
        SELECT  a.product_ref     AS ProductRef,
                a.warehouse_code  AS WarehouseCode,
                b.name            AS WarehouseName,
                a.available_units AS AvailableUnits
        FROM    ecom.vw_availability AS a
        JOIN    ecom.vw_branches     AS b
               ON b.warehouse_code = a.warehouse_code
              AND b.pickup_enabled = 1
        WHERE   a.product_ref = @ProductRef
        ORDER BY b.name;
        """;

    private const string SelectBranches = """
        SELECT  warehouse_code AS WarehouseCode,
                name           AS Name,
                city           AS City
        FROM    ecom.vw_branches
        WHERE   pickup_enabled = 1
        ORDER BY name;
        """;

    private const string SelectCategories = """
        SELECT  category_code     AS CategoryCode,
                category_name     AS CategoryName,
                family_code       AS FamilyCode,
                family_name       AS FamilyName,
                is_parent         AS IsParent,
                products          AS Products,
                products_in_stock AS ProductsInStock
        FROM    ecom.vw_categories
        ORDER BY category_code, family_code;
        """;

    private const string SelectBrands = """
        SELECT  brand             AS Brand,
                products          AS Products,
                products_in_stock AS ProductsInStock
        FROM    ecom.vw_brands
        ORDER BY products_in_stock DESC, brand;
        """;

    private readonly string SelectProductTypes = campaign.Active ? $"""
        SELECT product_type AS ProductType, COUNT(*) AS Products,
               SUM(CASE WHEN in_stock = 1 THEN 1 ELSE 0 END) AS ProductsInStock,
               MIN(price) AS MinPrice, MAX(price) AS MaxPrice
        FROM {campaign.ProductSource}
        WHERE product_type IS NOT NULL
        GROUP BY product_type
        ORDER BY ProductsInStock DESC, Products DESC, ProductType;
        """ : """
        SELECT  product_type      AS ProductType,
                products          AS Products,
                products_in_stock AS ProductsInStock,
                min_price         AS MinPrice,
                max_price         AS MaxPrice
        FROM    ecom.vw_product_types
        ORDER BY products_in_stock DESC, products DESC, product_type;
        """;

    private const string CountProducts = "SELECT COUNT(*) FROM ecom.vw_products;";

    public async Task<ProductPage> GetProductsAsync(
        ProductFilter filter, int skip, int take, CancellationToken ct)
    {
        var parameters = campaign.Parameters(new
        {
            Search = ToLikePattern(filter.Search),
            FamilyCode = Normalise(filter.FamilyCode),
            CategoryCode = Normalise(filter.CategoryCode),
            Brand = Normalise(filter.Brand)?.ToUpperInvariant(),
            InStockOnly = filter.InStockOnly ? 1 : 0,
            PublishedOnly = filter.PublishedOnly ? 1 : 0,
            filter.MinPrice,
            filter.MaxPrice,
            Sort = (int)filter.Sort,
            ProductType = Normalise(filter.ProductType)?.ToUpperInvariant(),
            filter.IsOriginal,
            Skip = skip,
            Take = take
        });

        await using var connection = await connections.OpenAsync(ct);
        var rows = await connection.QueryAsync<ProductCountedRow>(
            new CommandDefinition(SelectProducts, parameters,
                commandType: CommandType.Text,
                commandTimeout: CommandTimeoutSeconds,
                cancellationToken: ct));

        var list = rows.AsList();

        if (list.Count > 0)
        {
            return new ProductPage(
                list.Select(r => new ProductRow(
                    r.ProductRef, r.Name, r.Brand, r.FamilyCode, r.FamilyName,
                    r.CategoryCode, r.Unit, r.Barcode, r.Price, r.OriginalPrice, r.DiscountPercent, r.InStock,
                    r.ProductType, r.IsOriginal, r.Published)).ToList(),
                list[0].TotalCount);
        }

        // Nothing on the first page means nothing at all — no second query needed.
        if (skip == 0)
        {
            return new ProductPage([], 0);
        }

        // An empty later page carries no window count, so ask for it directly. This
        // is the only path that costs a second round trip, and it only happens when
        // someone walks past the end of the results.
        var total = await connection.ExecuteScalarAsync<int>(
            new CommandDefinition(CountFilteredProducts, parameters,
                commandType: CommandType.Text,
                commandTimeout: CommandTimeoutSeconds,
                cancellationToken: ct));

        return new ProductPage([], total);
    }

    public async Task<ProductRow?> GetProductAsync(string productRef, CancellationToken ct)
    {
        await using var connection = await connections.OpenAsync(ct);
        return await connection.QuerySingleOrDefaultAsync<ProductRow>(
            new CommandDefinition(SelectProduct, campaign.Parameters(new { ProductRef = productRef }),
                commandTimeout: CommandTimeoutSeconds, cancellationToken: ct));
    }

    public async Task<IReadOnlyList<AvailabilityRow>> GetAvailabilityAsync(string productRef, CancellationToken ct)
    {
        await using var connection = await connections.OpenAsync(ct);
        var rows = await connection.QueryAsync<AvailabilityRow>(
            new CommandDefinition(SelectAvailability, new { ProductRef = productRef },
                commandTimeout: CommandTimeoutSeconds, cancellationToken: ct));
        return rows.AsList();
    }

    public async Task<IReadOnlyList<BranchRow>> GetBranchesAsync(CancellationToken ct)
    {
        await using var connection = await connections.OpenAsync(ct);
        var rows = await connection.QueryAsync<BranchRow>(
            new CommandDefinition(SelectBranches, commandTimeout: CommandTimeoutSeconds, cancellationToken: ct));
        return rows.AsList();
    }

    public async Task<IReadOnlyList<CategoryRow>> GetCategoriesAsync(CancellationToken ct)
    {
        await using var connection = await connections.OpenAsync(ct);
        var rows = await connection.QueryAsync<CategoryRow>(
            new CommandDefinition(SelectCategories, commandTimeout: CommandTimeoutSeconds, cancellationToken: ct));
        return rows.AsList();
    }

    public async Task<IReadOnlyList<BrandRow>> GetBrandsAsync(CancellationToken ct)
    {
        await using var connection = await connections.OpenAsync(ct);
        var rows = await connection.QueryAsync<BrandRow>(
            new CommandDefinition(SelectBrands, commandTimeout: CommandTimeoutSeconds, cancellationToken: ct));
        return rows.AsList();
    }

    public async Task<IReadOnlyList<ProductTypeRow>> GetProductTypesAsync(CancellationToken ct)
    {
        await using var connection = await connections.OpenAsync(ct);
        var rows = await connection.QueryAsync<ProductTypeRow>(
            new CommandDefinition(SelectProductTypes, campaign.Parameters(), commandTimeout: CommandTimeoutSeconds, cancellationToken: ct));
        return rows.AsList();
    }

    public async Task<int> CountProductsAsync(CancellationToken ct)
    {
        await using var connection = await connections.OpenAsync(ct);
        return await connection.ExecuteScalarAsync<int>(
            new CommandDefinition(CountProducts, commandTimeout: CommandTimeoutSeconds, cancellationToken: ct));
    }

    private static string? Normalise(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    /// <summary>
    /// Wraps a search term for LIKE and escapes the wildcards a customer may type.
    /// Without this, a search for "50%" scans the whole catalogue and matches everything.
    /// </summary>
    private static string? ToLikePattern(string? search)
    {
        if (string.IsNullOrWhiteSpace(search))
        {
            return null;
        }

        var escaped = search.Trim()
            .Replace("\\", "\\\\", StringComparison.Ordinal)
            .Replace("%", "\\%", StringComparison.Ordinal)
            .Replace("_", "\\_", StringComparison.Ordinal)
            .Replace("[", "\\[", StringComparison.Ordinal);

        return $"%{escaped}%";
    }
}
