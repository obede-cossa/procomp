import Link from "next/link";

import { t } from "@/lib/i18n";
import { departmentBySlug, typeLabel } from "@/lib/departments";
import { formatPrice } from "@/lib/product";
import { hasActiveFilters, hrefWith, type CatalogFilters } from "@/lib/filters";

function Chip({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      scroll={false}
      className="inline-flex items-center gap-1.5 rounded-full border border-line-strong py-1 pr-2 pl-3 text-xs
                 text-ink-2 transition-colors hover:border-brand"
    >
      {children}
      <span aria-hidden className="text-ink-3">
        ×
      </span>
    </Link>
  );
}

/**
 * Shows what is narrowing the list, each removable on its own. Without this a
 * customer who lands on a filtered link has no idea why the catalogue looks small.
 */
export function ActiveFilters({
  filters,
  categoryName,
  familyName,
}: {
  filters: CatalogFilters;
  categoryName?: string;
  familyName?: string;
}) {
  if (!hasActiveFilters(filters)) return null;

  const priceLabel =
    filters.minPrice !== undefined && filters.maxPrice !== undefined
      ? `${formatPrice(filters.minPrice)} – ${formatPrice(filters.maxPrice)}`
      : filters.minPrice !== undefined
        ? `≥ ${formatPrice(filters.minPrice)}`
        : filters.maxPrice !== undefined
          ? `≤ ${formatPrice(filters.maxPrice)}`
          : null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {filters.q ? (
        <Chip href={hrefWith(filters, { q: undefined })}>“{filters.q}”</Chip>
      ) : null}

      {filters.dept ? (
        <Chip href={hrefWith(filters, { dept: undefined, types: [], brands: [], original: undefined })}>
          {departmentBySlug(filters.dept)?.name ?? filters.dept}
        </Chip>
      ) : null}

      {filters.family ? (
        <Chip href={hrefWith(filters, { family: undefined })}>
          {familyName ?? filters.family}
        </Chip>
      ) : filters.category ? (
        <Chip href={hrefWith(filters, { category: undefined })}>
          {categoryName ?? filters.category}
        </Chip>
      ) : null}

      {filters.types.map((type) => (
        <Chip key={type} href={hrefWith(filters, { types: filters.types.filter((v) => v !== type) })}>
          {typeLabel(type)}
        </Chip>
      ))}

      {filters.brands.map((brand) => (
        <Chip key={brand} href={hrefWith(filters, { brands: filters.brands.filter((v) => v !== brand) })}>
          {brand}
        </Chip>
      ))}

      {filters.withImage ? (
        <Chip href={hrefWith(filters, { withImage: undefined })}>
          {t("filters.withPhoto")}
        </Chip>
      ) : null}

      {filters.original !== undefined ? (
        <Chip href={hrefWith(filters, { original: undefined })}>
          {filters.original ? t("filters.originalOnly") : t("filters.compatibleOnly")}
        </Chip>
      ) : null}

      {priceLabel ? (
        <Chip href={hrefWith(filters, { minPrice: undefined, maxPrice: undefined })}>
          {priceLabel}
        </Chip>
      ) : null}

      {!filters.inStock ? (
        <Chip href={hrefWith(filters, { inStock: true })}>{t("filters.includingOutOfStock")}</Chip>
      ) : null}

      <Link
        href="/produtos"
        className="text-xs text-ink-2 underline underline-offset-4 hover:text-ink"
      >
        {t("filters.clearAll")}
      </Link>
    </div>
  );
}