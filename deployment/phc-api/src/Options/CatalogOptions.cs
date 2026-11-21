using System.ComponentModel.DataAnnotations;

namespace PhcCatalog.Api.Options;

/// <summary>
/// Everything about this API that an operator may need to change without a rebuild.
/// </summary>
public sealed class CatalogOptions
{
    public const string SectionName = "Catalog";

    /// <summary>Connection string to the PHC database, using the read-only login.</summary>
    [Required(AllowEmptyStrings = false)]
    public string ConnectionString { get; init; } = string.Empty;

    /// <summary>How long a catalogue page stays cached. Products change slowly.</summary>
    [Range(0, 3600)]
    public int ProductCacheSeconds { get; init; } = 300;

    /// <summary>
    /// How long an availability figure stays cached. Keep this short: it is the
    /// number a customer decides to drive across town on.
    /// </summary>
    [Range(0, 300)]
    public int AvailabilityCacheSeconds { get; init; } = 20;

    /// <summary>Largest page the API will serve regardless of what the caller asks for.</summary>
    [Range(1, 500)]
    public int MaxPageSize { get; init; } = 100;

    /// <summary>Units subtracted from every availability figure before it is published.</summary>
    [Range(0, 1000)]
    public decimal SafetyBuffer { get; init; } = 0m;

    /// <summary>At or below this many units, availability is reported as "low" rather than a count.</summary>
    [Range(0, 1000)]
    public decimal LowStockThreshold { get; init; } = 3m;

    /// <summary>
    /// Publish exact unit counts alongside the band. Leave false for public traffic:
    /// a precise count invites arguments over one unit and leaks inventory data.
    /// </summary>
    public bool ExposeUnitCounts { get; init; }

    /// <summary>Origins allowed to call this API from a browser.</summary>
    public string[] AllowedOrigins { get; init; } = [];
}
