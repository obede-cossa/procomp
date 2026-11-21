using System.Data;
using Dapper;

namespace PhcCatalog.Api.Catalog;

public sealed class CampaignPricing
{
    // Fixed references match a single SKU. A trailing % marks a truncated reference
    // from the offer, accepted only if unique across the entire sellable catalogue.
    private static readonly (string Pattern, int Percent)[] Rules =
    [
        ("PCPTHP840CI7G81165", 40),
        ("PCPTDELLLAT5530TI5", 35),
        ("PCPTDELLLATITE5420", 40),
        ("PCOMPDELL5000MFF", 50),
        ("PCOMPDELLO5090MF", 50),
        ("PIPADAIR4-64GBCE%", 25),
        ("PIPADSILVER256%", 25),
        ("PIPHONE14128GBS%", 30),
        ("PCELSAMS23S911B/DS", 40),
        ("PCOLJBLFLIP6SQUAD", 50),
        ("PCOLHISELEDNH5120G", 50),
        ("PCOLHISELEDNHS214", 10),
        ("PCOLJBLCLIP4", 10),
        ("PIMPHPLASERJM255DW", 10),
        ("PIMPHPMFP3103FD%", 10),
        ("PMONDELL18.5\"LE%", 50),
        ("PMONDELL24INS24%", 32),
        ("PIMPBROHL-L5200%", 15),
        ("PIMPBROTHERQL-8%", 15),
        ("PIMPBRODCP-L551%", 15),
        ("PHEADJBL500BTW%", 5),
        ("PCAMPROCOMPVI%", 50),
        ("PMONTCL-CBU-65C645", 22)
    ];

    public bool Active { get; }
    public string ProductSource { get; }

    public CampaignPricing(bool active)
    {
        Active = active;
        if (!active)
        {
            ProductSource = "(SELECT p.*, p.price AS original_price, 0 AS discount_percent FROM ecom.vw_products AS p) AS priced";
            return;
        }

        var values = string.Join(", ", Rules.Select((_, i) => $"(@CampaignRef{i}, @CampaignPct{i})"));
        ProductSource = $"""
            (SELECT p.product_ref, p.name, p.brand, p.family_code, p.family_name, p.category_code,
                    p.unit, p.barcode, p.in_stock, p.product_type, p.is_original, p.published, p.updated_at,
                    p.price AS original_price, COALESCE(c.pct, 0) AS discount_percent,
                    CAST(p.price * (100 - COALESCE(c.pct, 0)) / 100.0 AS decimal(19,2)) AS price
             FROM ecom.vw_products AS p
             LEFT JOIN (
                 SELECT MIN(candidate.product_ref) AS product_ref, offer.pct
                 FROM (VALUES {values}) AS offer(pattern, pct)
                 JOIN ecom.vw_products AS candidate ON candidate.product_ref LIKE offer.pattern
                 GROUP BY offer.pattern, offer.pct
                 HAVING COUNT(*) = 1
             ) AS c ON c.product_ref = p.product_ref) AS priced
            """;
    }

    public DynamicParameters Parameters(object? filter = null)
    {
        var parameters = new DynamicParameters(filter);
        if (Active)
        {
            for (int i = 0; i < Rules.Length; i++)
            {
                parameters.Add($"CampaignRef{i}", Rules[i].Pattern, DbType.AnsiString, size: 100);
                parameters.Add($"CampaignPct{i}", Rules[i].Percent);
            }
        }
        return parameters;
    }
}
