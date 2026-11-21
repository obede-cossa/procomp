import Link from "next/link";

import type { CatalogView } from "@/lib/catalog";
import { hrefWith, toggle, type CatalogFilters } from "@/lib/filters";
import { t } from "@/lib/i18n";
import { formatUnits } from "@/lib/product";

/** Brand pills shown above the grid inside a category. */
const BRAND_PILLS = 10;

function Pill({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={active ? "true" : undefined}
      className={[
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] whitespace-nowrap transition-colors",
        active
          ? "border-brand bg-brand text-on-brand"
          : "border-line-strong bg-surface text-ink-2 hover:border-brand hover:text-ink",
      ].join(" ")}
    >
      {children}
    </Link>
  );
}

/**
 * The second and third ways in, beside the sidebar. A row of categories that
 * works on a phone without opening the filter panel, and — once inside a
 * category — its brands as one-tap pills, the way the big shops put "HP · Dell ·
 * Lenovo" right above the laptops.
 */
export function QuickFilters({
  filters,
  view,
}: {
  filters: CatalogFilters;
  view: CatalogView;
}) {
  const { department, facets } = view;
  const toDepartment = (slug: string | undefined) =>
    hrefWith(filters, {
      dept: slug,
      types: [],
      brands: [],
      original: undefined,
      category: undefined,
      family: undefined,
    });

  return (
    <div className="flex flex-col gap-2.5">
      <nav
        aria-label={t("filters.shopByCategory")}
        className="no-bar -mx-3 flex gap-2 overflow-x-auto px-3 pb-0.5 sm:mx-0 sm:px-0"
      >
        <Pill href={toDepartment(undefined)} active={!department}>
          {t("filters.allCategories")}
        </Pill>
        {facets.departments.map(({ department: d, count }) => (
          <Pill key={d.slug} href={toDepartment(d.slug)} active={department?.slug === d.slug}>
            {d.name}
            <span className="text-[11px] tabular-nums opacity-70">{formatUnits(count)}</span>
          </Pill>
        ))}
      </nav>

      {department && facets.brands.length > 1 ? (
        <div className="no-bar -mx-3 flex items-center gap-2 overflow-x-auto px-3 sm:mx-0 sm:flex-wrap sm:px-0">
          <span className="shrink-0 text-xs font-semibold text-ink-2">
            {t("filters.brandsIn").replace("{d}", department.name)}
          </span>
          {facets.brands.slice(0, BRAND_PILLS).map((brand) => (
            <Pill
              key={brand.value}
              href={hrefWith(filters, { brands: toggle(filters.brands, brand.value) })}
              active={filters.brands.includes(brand.value)}
            >
              {brand.label}
              <span className="text-[11px] tabular-nums opacity-70">{formatUnits(brand.count)}</span>
            </Pill>
          ))}
        </div>
      ) : null}
    </div>
  );
}
