namespace PhcCatalog.Api.Catalog;

/// <summary>How much of a product may be promised, without publishing a raw count.</summary>
public enum AvailabilityBand
{
    Unavailable,
    Low,
    Available
}

/// <summary>How a product listing is ordered.</summary>
public enum ProductSort
{
    /// <summary>Alphabetical. The only stable order when no other signal exists.</summary>
    Name,
    PriceAscending,
    PriceDescending,
    /// <summary>Recently changed in PHC first — the closest thing to "new arrivals".</summary>
    Newest
}

/// <summary>A product as the storefront sees it.</summary>
/// <param name="Ref">PHC article reference. Stable, and the key for everything downstream.</param>
/// <param name="Name">Description as entered in PHC, trimmed and stripped of control characters.</param>
/// <param name="Brand">From st.usr1, normalised. Null where PHC has no brand or a placeholder.</param>
/// <param name="FamilyCode">st.familia — a leaf code such as "7101".</param>
/// <param name="FamilyName">st.faminome, the human-readable family. Prefer this for display.</param>
/// <param name="CategoryCode">Top-level code the family rolls up to, e.g. "7101" → "7000".</param>
/// <param name="Unit">st.unidade — UN, CX and so on. Null when not set.</param>
/// <param name="Barcode">st.codigo. Null when the article has no barcode.</param>
/// <param name="Price">
/// Final shop price in meticais after the campaign discount.
/// </param>
/// <param name="OriginalPrice">Catalogue price before the shop discount, on the same VAT basis.</param>
/// <param name="DiscountPercent">Shop discount percentage, zero for a regular price.</param>
/// <param name="InStock">
/// Company-wide stock less what is reserved or captive. Coarse by design — the
/// per-branch truth is in the availability endpoint. 78% of the catalogue is false.
/// </param>
/// <param name="ProductType">
/// Normalised product type — TONER, TINTEIRO, PORTÁTIL and so on. Derived from the
/// reference prefix for consumables and mapped from st.usr4 otherwise. Null where
/// nothing classifies it, which is about a quarter of the catalogue.
/// </param>
/// <param name="IsOriginal">
/// True for an OEM cartridge, false for a compatible, null for anything that is not
/// a consumable. Of the products actually in stock, 340 are original and 374 are
/// compatible — which makes this the most consequential filter on the storefront,
/// since the same printer takes an 11.850 MT original or a 2.974 MT Protoner.
/// </param>
/// <param name="Published">
/// PHC's own st.vaiwww flag. Exposed but deliberately NOT filtered on: only 292
/// articles carry it and the eleven best-selling products in the company do not.
/// </param>
public sealed record ProductDto(
    string Ref,
    string Name,
    string? Brand,
    string? FamilyCode,
    string? FamilyName,
    string? CategoryCode,
    string? Unit,
    string? Barcode,
    decimal Price,
    decimal OriginalPrice,
    int DiscountPercent,
    bool InStock,
    string? ProductType,
    bool? IsOriginal,
    bool Published);

/// <summary>Availability of one product at one branch.</summary>
public sealed record BranchAvailabilityDto(
    string WarehouseCode,
    string WarehouseName,
    AvailabilityBand Band,
    decimal? Units);

/// <summary>A product plus where it can be collected.</summary>
public sealed record ProductDetailDto(
    ProductDto Product,
    IReadOnlyList<BranchAvailabilityDto> Availability,
    int? CampaignPickupLevel = null);

/// <summary>A branch a customer may choose for collection.</summary>
public sealed record BranchDto(
    string WarehouseCode,
    string Name,
    string? City);

/// <summary>One leaf family inside a category.</summary>
public sealed record FamilyDto(
    string Code,
    string? Name,
    int Products,
    int ProductsInStock);

/// <summary>
/// A top-level category and the families under it. The hierarchy is derived from
/// PHC's numeric family codes — 7101 LAPTOPS rolls up to 7000 INFORMATICA — which
/// nobody documented but which the data follows consistently.
/// </summary>
public sealed record CategoryDto(
    string Code,
    string? Name,
    int Products,
    int ProductsInStock,
    IReadOnlyList<FamilyDto> Families);

/// <summary>A brand facet entry.</summary>
public sealed record BrandDto(
    string Brand,
    int Products,
    int ProductsInStock);

/// <summary>
/// A product-type facet entry. Sorted by stock, because the distribution is
/// extreme: TONER has 445 in stock and TINTEIRO 265, then it falls to 16 and
/// below. The tail exists but no customer reaches it.
/// </summary>
public sealed record ProductTypeDto(
    string ProductType,
    int Products,
    int ProductsInStock,
    decimal MinPrice,
    decimal MaxPrice);

/// <summary>
/// Offset pagination. <paramref name="Total"/> is how many rows the filter matched,
/// counted in the same pass as the page — a storefront that cannot say "48 products"
/// or offer a last page feels broken, and at this catalogue size the count is free.
/// </summary>
/// <param name="Items">The rows on this page, already in the requested order.</param>
/// <param name="Page">1-based page number, echoed back so a client need not track it.</param>
/// <param name="PageSize">Rows per page, after the server's clamp.</param>
/// <param name="HasMore">True when a further page exists.</param>
/// <param name="Total">
/// How many rows the filter matched, whichever page was asked for. An empty Items
/// with a non-zero Total therefore means "you walked past the end", which a client
/// can act on; zero means the filter genuinely matched nothing.
/// </param>
public sealed record PagedDto<T>(
    IReadOnlyList<T> Items,
    int Page,
    int PageSize,
    bool HasMore,
    int Total);

/// <summary>Result of the readiness probe.</summary>
public sealed record HealthDto(
    string Status,
    long DatabaseLatencyMs,
    int ProductCount);
