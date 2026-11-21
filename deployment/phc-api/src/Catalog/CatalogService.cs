using System.Diagnostics;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Options;
using PhcCatalog.Api.Options;

namespace PhcCatalog.Api.Catalog;

public interface ICatalogService
{
    Task<PagedDto<ProductDto>> GetProductsAsync(ProductFilter filter, int page, int pageSize, CancellationToken ct);
    Task<ProductDetailDto?> GetProductAsync(string productRef, CancellationToken ct);
    Task<IReadOnlyList<BranchAvailabilityDto>?> GetAvailabilityAsync(string productRef, CancellationToken ct);
    Task<IReadOnlyList<BranchDto>> GetBranchesAsync(CancellationToken ct);
    Task<IReadOnlyList<CategoryDto>> GetCategoriesAsync(CancellationToken ct);
    Task<IReadOnlyList<BrandDto>> GetBrandsAsync(CancellationToken ct);
    Task<IReadOnlyList<ProductTypeDto>> GetProductTypesAsync(CancellationToken ct);
    Task<HealthDto> GetHealthAsync(CancellationToken ct);
}

/// <summary>
/// Turns rows into the shapes the storefront consumes, and decides what the public
/// is allowed to know about stock.
/// </summary>
public sealed class CatalogService(
    ICatalogRepository repository,
    IMemoryCache cache,
    IOptions<CatalogOptions> options) : ICatalogService
{
    private readonly CatalogOptions _options = options.Value;

    public async Task<PagedDto<ProductDto>> GetProductsAsync(
        ProductFilter filter, int page, int pageSize, CancellationToken ct)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, _options.MaxPageSize);

        var key = string.Join('|',
            "products", filter.Search?.Trim().ToLowerInvariant(), filter.FamilyCode,
            filter.CategoryCode, filter.Brand?.ToUpperInvariant(), filter.InStockOnly,
            filter.MinPrice, filter.MaxPrice, filter.Sort,
            filter.ProductType?.ToUpperInvariant(), filter.IsOriginal,
            filter.PublishedOnly, page, pageSize);

        return await GetOrCreateAsync(key, _options.ProductCacheSeconds, async () =>
        {
            var skip = (page - 1) * pageSize;
            var result = await repository.GetProductsAsync(filter, skip, pageSize, ct);
            var items = result.Rows.Select(ToDto).ToList();
            return new PagedDto<ProductDto>(
                items, page, pageSize,
                HasMore: skip + items.Count < result.Total,
                Total: result.Total);
        });
    }

    public async Task<ProductDetailDto?> GetProductAsync(string productRef, CancellationToken ct)
    {
        var product = await GetOrCreateAsync($"product:{productRef}", _options.ProductCacheSeconds,
            () => repository.GetProductAsync(productRef, ct));

        if (product is null)
        {
            return null;
        }

        var rows = await GetAvailabilityRowsAsync(productRef, ct);
        // The campaign meter reports 0–4 units or 5+ across pickup branches.
        // Keep the existing per-warehouse unit visibility setting independent.
        int? campaignPickupLevel = product.Published && product.DiscountPercent > 0 && rows.Count > 0
            ? (int)Math.Min(5m, decimal.Floor(rows.Sum(AvailableAfterBuffer)))
            : null;
        return new ProductDetailDto(ToDto(product), rows.Select(ToDto).ToList(), campaignPickupLevel);
    }

    public async Task<IReadOnlyList<BranchAvailabilityDto>?> GetAvailabilityAsync(string productRef, CancellationToken ct)
    {
        var rows = await GetAvailabilityRowsAsync(productRef, ct);

        return rows.Count == 0 ? null : rows.Select(ToDto).ToList();
    }

    private Task<IReadOnlyList<AvailabilityRow>> GetAvailabilityRowsAsync(string productRef, CancellationToken ct) =>
        GetOrCreateAsync($"avail:{productRef}", _options.AvailabilityCacheSeconds,
            () => repository.GetAvailabilityAsync(productRef, ct));

    private decimal AvailableAfterBuffer(AvailabilityRow row) =>
        Math.Max(0m, row.AvailableUnits - _options.SafetyBuffer);

    public async Task<IReadOnlyList<BranchDto>> GetBranchesAsync(CancellationToken ct)
    {
        var rows = await GetOrCreateAsync("branches", _options.ProductCacheSeconds,
            () => repository.GetBranchesAsync(ct));

        return rows.Select(r => new BranchDto(r.WarehouseCode.Trim(), r.Name.Trim(), r.City?.Trim())).ToList();
    }

    /// <summary>
    /// Builds the two-level tree the navigation needs. A category whose families are
    /// all empty is dropped entirely — offering a customer a door into nothing is
    /// worse than not offering the door.
    /// </summary>
    public async Task<IReadOnlyList<CategoryDto>> GetCategoriesAsync(CancellationToken ct)
    {
        var rows = await GetOrCreateAsync("categories", _options.ProductCacheSeconds,
            () => repository.GetCategoriesAsync(ct));

        return rows
            .GroupBy(r => r.CategoryCode)
            .Select(group => new CategoryDto(
                Code: group.Key.Trim(),
                Name: group.Select(r => r.CategoryName).FirstOrDefault(n => !string.IsNullOrWhiteSpace(n))?.Trim()
                      ?? group.Select(r => r.FamilyName).FirstOrDefault(n => !string.IsNullOrWhiteSpace(n))?.Trim(),
                Products: group.Sum(r => r.Products),
                ProductsInStock: group.Sum(r => r.ProductsInStock),
                Families: group
                    // A leaf identical to its parent is the parent's own row, not a child.
                    .Where(r => !r.IsParent)
                    .OrderByDescending(r => r.ProductsInStock)
                    .ThenBy(r => r.FamilyName)
                    .Select(r => new FamilyDto(r.FamilyCode.Trim(), r.FamilyName?.Trim(), r.Products, r.ProductsInStock))
                    .ToList()))
            .Where(category => category.Products > 0)
            .OrderByDescending(category => category.ProductsInStock)
            .ThenByDescending(category => category.Products)
            .ToList();
    }

    public async Task<IReadOnlyList<BrandDto>> GetBrandsAsync(CancellationToken ct)
    {
        var rows = await GetOrCreateAsync("brands", _options.ProductCacheSeconds,
            () => repository.GetBrandsAsync(ct));

        return rows
            .Select(r => new BrandDto(r.Brand.Trim(), r.Products, r.ProductsInStock))
            .ToList();
    }

    /// <summary>
    /// Ordered by stock, and the tail is dropped. TONER has 445 in stock, TINTEIRO
    /// 265, and then it collapses to single digits — a facet listing 158 types would
    /// bury the two that are the business.
    /// </summary>
    public async Task<IReadOnlyList<ProductTypeDto>> GetProductTypesAsync(CancellationToken ct)
    {
        var rows = await GetOrCreateAsync("producttypes", _options.ProductCacheSeconds,
            () => repository.GetProductTypesAsync(ct));

        return rows
            .Where(r => !string.IsNullOrWhiteSpace(r.ProductType))
            .Select(r => new ProductTypeDto(
                r.ProductType.Trim(), r.Products, r.ProductsInStock, r.MinPrice, r.MaxPrice))
            .ToList();
    }

    public async Task<HealthDto> GetHealthAsync(CancellationToken ct)
    {
        var stopwatch = Stopwatch.StartNew();
        var count = await repository.CountProductsAsync(ct);
        stopwatch.Stop();

        return new HealthDto(
            Status: count > 0 ? "ok" : "degraded",
            DatabaseLatencyMs: stopwatch.ElapsedMilliseconds,
            ProductCount: count);
    }

    private static ProductDto ToDto(ProductRow row) => new(
        Ref: row.ProductRef.Trim(),
        Name: row.Name.Trim(),
        Brand: row.Brand?.Trim(),
        FamilyCode: row.FamilyCode?.Trim(),
        FamilyName: row.FamilyName?.Trim(),
        CategoryCode: row.CategoryCode?.Trim(),
        Unit: row.Unit?.Trim(),
        Barcode: row.Barcode?.Trim(),
        Price: row.Price,
        OriginalPrice: row.OriginalPrice,
        DiscountPercent: row.DiscountPercent,
        InStock: row.InStock,
        ProductType: row.ProductType?.Trim(),
        IsOriginal: row.IsOriginal,
        Published: row.Published);

    private BranchAvailabilityDto ToDto(AvailabilityRow row)
    {
        var units = AvailableAfterBuffer(row);

        var band = units switch
        {
            <= 0 => AvailabilityBand.Unavailable,
            var u when u <= _options.LowStockThreshold => AvailabilityBand.Low,
            _ => AvailabilityBand.Available
        };

        return new BranchAvailabilityDto(
            WarehouseCode: row.WarehouseCode.Trim(),
            WarehouseName: row.WarehouseName.Trim(),
            Band: band,
            Units: _options.ExposeUnitCounts ? Math.Max(0, units) : null);
    }

    private async Task<T> GetOrCreateAsync<T>(string key, int seconds, Func<Task<T>> factory)
    {
        if (seconds <= 0)
        {
            return await factory();
        }

        if (cache.TryGetValue(key, out T? hit) && hit is not null)
        {
            return hit;
        }

        var value = await factory();

        if (value is not null)
        {
            cache.Set(key, value, TimeSpan.FromSeconds(seconds));
        }

        return value;
    }
}
