import Link from "next/link";

import type { CatalogView, Count } from "@/lib/catalog";
import { t } from "@/lib/i18n";
import { formatUnits } from "@/lib/product";
import { hrefWith, toParams, toggle, type CatalogFilters } from "@/lib/filters";

/** Brands listed under a category in the tree before "ver mais". */
const TREE_BRANDS_SHOWN = 6;
/** Rows in a checkbox facet before the rest fold away. */
const FACET_SHOWN = 8;

function Mark({ kind, on }: { kind: "check" | "radio"; on: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={[
        "grid size-4 shrink-0 place-items-center border text-[10px] leading-none transition-colors",
        kind === "radio" ? "rounded-full" : "rounded-[4px]",
        on ? "border-brand bg-brand text-on-brand" : "border-line-strong bg-surface",
      ].join(" ")}
    >
      {on ? (kind === "radio" ? <span className="size-1.5 rounded-full bg-on-brand" /> : "✓") : null}
    </span>
  );
}

/** A filter row. Links, not inputs, so the panel works with JavaScript off. */
function Option({
  href,
  label,
  count,
  active,
  mark,
}: {
  href: string;
  label: string;
  count?: number;
  active: boolean;
  /** Checkbox for "any of", radio for "one of", nothing for plain navigation. */
  mark?: "check" | "radio";
}) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={active ? "true" : undefined}
      className={[
        "flex items-center gap-2 rounded px-2 py-1 text-sm transition-colors",
        active && !mark
          ? "bg-brand-tint font-semibold text-brand-ink ring-1 ring-brand-line"
          : active
            ? "font-semibold text-ink"
            : "text-ink-2 hover:bg-surface-2",
      ].join(" ")}
    >
      {mark ? <Mark kind={mark} on={active} /> : null}
      <span className="truncate">{label}</span>
      {count === undefined ? null : (
        <span className="ml-auto pl-2 text-[11px] text-ink-3 tabular-nums">
          {formatUnits(count)}
        </span>
      )}
    </Link>
  );
}

function Section({
  title,
  children,
  action,
}: {
  title: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-0.5 border-t border-line pt-4 first:border-t-0 first:pt-0">
      <div className="flex items-baseline justify-between px-2 pb-1.5">
        <h3 className="text-[11px] font-semibold tracking-wide text-ink-2 uppercase">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

/** The first `shown` rows, and the rest behind a native disclosure. */
function Folded<T>({
  items,
  shown,
  more,
  render,
}: {
  items: T[];
  shown: number;
  more: string;
  render: (item: T) => React.ReactNode;
}) {
  return (
    <>
      {items.slice(0, shown).map(render)}
      {items.length > shown ? (
        <details className="group/more">
          <summary className="cursor-pointer list-none rounded px-2 py-1 text-sm font-medium text-brand-ink hover:bg-surface-2 group-open/more:hidden">
            {more} ({items.length - shown})
          </summary>
          <div className="flex flex-col gap-0.5">{items.slice(shown).map(render)}</div>
        </details>
      ) : null}
    </>
  );
}

export function FilterPanel({
  filters,
  view,
}: {
  filters: CatalogFilters;
  view: CatalogView;
}) {
  const { facets, department } = view;

  /* Moving to another category starts that category fresh: an HP filter carried
     from Toners into Celulares would silently hide Samsung and Apple. */
  const inDepartment = (slug: string | undefined, brands: string[] = []) =>
    hrefWith(filters, {
      dept: slug,
      types: [],
      brands,
      original: undefined,
      category: undefined,
      family: undefined,
    });

  const selectedBrand = (value: string) => filters.brands.includes(value);
  const brandRow = (brand: Count) => (
    <Option
      key={brand.value}
      href={hrefWith(filters, { brands: toggle(filters.brands, brand.value) })}
      label={brand.label}
      count={brand.count}
      active={selectedBrand(brand.value)}
      mark="check"
    />
  );

  const priceActive = filters.minPrice !== undefined || filters.maxPrice !== undefined;

  // Price inputs post as a plain GET form, so the panel needs no client code.
  // Other active filters ride along as hidden fields.
  const carried = toParams({ ...filters, minPrice: undefined, maxPrice: undefined, page: 1 });

  return (
    <aside className="w-full lg:w-64 lg:shrink-0">
      {/*
        Collapsed below `lg`: open, the panel is taller than the screen and hides
        every product. A checkbox and label rather than a client component, so it
        stays server-rendered and closes again after a filter is applied.
      */}
      <input type="checkbox" id="filters-toggle" className="peer sr-only" />
      <label
        htmlFor="filters-toggle"
        className="flex cursor-pointer items-center justify-between rounded-md border border-line-strong
                   px-3 py-2 text-sm font-medium select-none peer-focus-visible:outline-2
                   peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent
                   peer-checked:[&_span]:rotate-45 lg:hidden"
      >
        {t("filters.title")}
        <span aria-hidden="true" className="text-lg leading-none text-ink-3 transition-transform">
          +
        </span>
      </label>

      <div className="mt-4 hidden flex-col gap-4 peer-checked:flex lg:mt-0 lg:flex">

        {/* Category, then its brands — the way people shop here: "a laptop",
            then "an HP one". Every category opens without leaving the page, so
            the brands on offer are visible before committing to a click. */}
        <Section title={t("filters.categories")}>
          <Option
            href={inDepartment(undefined)}
            label={t("filters.allCategories")}
            active={!department && !filters.category && !filters.family}
          />
          {facets.departments.map(({ department: d, count, brands }) => {
            const open = department?.slug === d.slug;
            return (
              <details key={d.slug} open={open} className="group/dept">
                <summary
                  className={[
                    "flex cursor-pointer list-none items-center gap-1 rounded pr-1 text-sm",
                    open ? "font-semibold text-ink" : "text-ink-2 hover:bg-surface-2",
                  ].join(" ")}
                >
                  <Link
                    href={inDepartment(d.slug)}
                    scroll={false}
                    className="min-w-0 flex-1 truncate px-2 py-1 hover:underline"
                  >
                    {d.name}
                  </Link>
                  <span className="text-[11px] font-normal text-ink-3 tabular-nums">
                    {formatUnits(count)}
                  </span>
                  <span
                    aria-hidden="true"
                    className="grid size-5 place-items-center text-ink-3 transition-transform group-open/dept:rotate-90"
                  >
                    ›
                  </span>
                </summary>

                <div className="mb-1 ml-3 flex flex-col gap-0.5 border-l border-line pl-1">
                  <Option
                    href={inDepartment(d.slug)}
                    label={t("filters.allBrands")}
                    active={open && filters.brands.length === 0}
                  />
                  <Folded
                    items={brands}
                    shown={TREE_BRANDS_SHOWN}
                    more={t("filters.moreBrands")}
                    render={(brand) => (
                      <Option
                        key={brand.value}
                        href={inDepartment(d.slug, [brand.value])}
                        label={brand.label}
                        count={brand.count}
                        active={
                          open && filters.brands.length === 1 && filters.brands[0] === brand.value
                        }
                      />
                    )}
                  />
                </div>
              </details>
            );
          })}
        </Section>

        {facets.types.length > 1 || filters.types.length > 0 ? (
          <Section title={t("filters.productTypes")}>
            <Folded
              items={facets.types}
              shown={FACET_SHOWN}
              more={t("filters.moreTypes")}
              render={(type) => (
                <Option
                  key={type.value}
                  href={hrefWith(filters, { types: toggle(filters.types, type.value) })}
                  label={type.label}
                  count={type.count}
                  active={filters.types.includes(type.value)}
                  mark="check"
                />
              )}
            />
          </Section>
        ) : null}

        {facets.brands.length > 0 ? (
          <Section
            title={department ? `${t("filters.brands")} · ${department.name}` : t("filters.brands")}
            action={
              filters.brands.length > 0 ? (
                <Link
                  href={hrefWith(filters, { brands: [] })}
                  scroll={false}
                  className="text-[11px] text-brand-ink underline underline-offset-2"
                >
                  {t("filters.clear")}
                </Link>
              ) : null
            }
          >
            {/* Ticked brands first, so a choice never hides inside "ver mais". */}
            <Folded
              items={[
                ...facets.brands.filter((b) => selectedBrand(b.value)),
                ...facets.brands.filter((b) => !selectedBrand(b.value)),
              ]}
              shown={Math.max(FACET_SHOWN, filters.brands.length)}
              more={t("filters.moreBrands")}
              render={brandRow}
            />
          </Section>
        ) : null}

        <Section
          title={t("filters.price")}
          action={
            priceActive ? (
              <Link
                href={hrefWith(filters, { minPrice: undefined, maxPrice: undefined })}
                scroll={false}
                className="text-[11px] text-brand-ink underline underline-offset-2"
              >
                {t("filters.clear")}
              </Link>
            ) : null
          }
        >
          {facets.prices.map((band) => (
            <Option
              key={band.label}
              href={hrefWith(filters, { minPrice: band.min, maxPrice: band.max })}
              label={band.label}
              count={band.count}
              active={filters.minPrice === band.min && filters.maxPrice === band.max}
              mark="radio"
            />
          ))}
          <form action="/produtos" method="get" className="flex flex-col gap-2 px-2 pt-2">
            {[...carried.entries()].map(([key, value], index) => (
              <input key={`${key}-${index}`} type="hidden" name={key} value={value} />
            ))}
            <div className="flex items-center gap-2">
              <input
                type="number"
                name="minPrice"
                min={0}
                step="1"
                inputMode="numeric"
                defaultValue={filters.minPrice ?? ""}
                aria-label={t("filters.priceMin")}
                placeholder={t("filters.priceMin")}
                className="w-full min-w-0 rounded border border-line-strong bg-surface px-2 py-1 text-sm tabular-nums"
              />
              <span className="text-ink-3">–</span>
              <input
                type="number"
                name="maxPrice"
                min={0}
                step="1"
                inputMode="numeric"
                defaultValue={filters.maxPrice ?? ""}
                aria-label={t("filters.priceMax")}
                placeholder={t("filters.priceMax")}
                className="w-full min-w-0 rounded border border-line-strong bg-surface px-2 py-1 text-sm tabular-nums"
              />
              <button
                type="submit"
                aria-label={t("filters.apply")}
                className="shrink-0 rounded border border-line-strong px-2 py-1 text-sm hover:border-brand"
              >
                OK
              </button>
            </div>
          </form>
        </Section>

        {/* Original vs compatible — the same printer takes an 11.850 MT original
            or a 2.974 MT Protoner, so this is the decision for consumables. It
            only shows while cartridges are in view. */}
        {facets.origin ? (
          <Section title={t("filters.origin")}>
            <Option
              href={hrefWith(filters, { original: undefined })}
              label={t("filters.anyOrigin")}
              active={filters.original === undefined}
              mark="radio"
            />
            {facets.origin.original > 0 || filters.original === true ? (
            <Option
              href={hrefWith(filters, { original: true })}
              label={t("filters.originalOnly")}
              count={facets.origin.original}
              active={filters.original === true}
              mark="radio"
            />
            ) : null}
            {facets.origin.compatible > 0 || filters.original === false ? (
            <Option
              href={hrefWith(filters, { original: false })}
              label={t("filters.compatibleOnly")}
              count={facets.origin.compatible}
              active={filters.original === false}
              mark="radio"
            />
            ) : null}
          </Section>
        ) : null}

        <Section title={t("filters.availability")}>
          <Option
            href={hrefWith(filters, { inStock: filters.inStock ? false : true })}
            label={t("filters.inStockOnly")}
            active={filters.inStock}
            mark="check"
          />
          <Option
            href={hrefWith(filters, { withImage: filters.withImage ? undefined : true })}
            label={t("filters.withPhoto")}
            count={facets.withImage}
            active={Boolean(filters.withImage)}
            mark="check"
          />
        </Section>
      </div>
    </aside>
  );
}
