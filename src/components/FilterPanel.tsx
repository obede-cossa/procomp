import Link from "next/link";

import type { Brand, Category, ProductType } from "@/lib/api";
import { t } from "@/lib/i18n";
import { formatUnits } from "@/lib/product";
import { hrefWith, toParams, type CatalogFilters } from "@/lib/filters";

/** How many brands to list before hiding the tail behind a details element. */
const BRANDS_SHOWN = 12;

/*
  Product types are capped harder than brands, and on purpose. The distribution
  is not a gentle curve: TONER has 445 in stock, TINTEIRO 265, and then it drops
  to 16 and keeps falling through 130-odd types holding one or two units each.
  Showing ten covers essentially the whole shop; showing all of them would bury
  the two that are the business.
*/
const TYPES_SHOWN = 10;

function Option({
  href,
  label,
  count,
  active,
  indented = false,
}: {
  href: string;
  label: string;
  /** Omitted where a count would be meaningless — the in-stock toggle, for one. */
  count?: number;
  active: boolean;
  indented?: boolean;
}) {
  return (
    <Link
      href={href}
      className={["flex items-center rounded px-2 py-1 text-sm transition-colors",
        indented ? "pl-5" : "",
        active
          ? "bg-brand-tint font-semibold text-brand-ink ring-1 ring-brand-line"
          : "text-ink-2 hover:bg-surface-2",
      ].join(" ")}
    >
      <span className="truncate">{label}</span>
      {count === undefined ? null : (
        <span
          className={["ml-auto pl-2 text-[11px] tabular-nums",
            active ? "opacity-60" : "text-ink-3",
          ].join(" ")}
        >
          {formatUnits(count)}
        </span>
      )}
    </Link>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-1">
      <h3 className="px-2 pb-1 text-[11px] font-semibold tracking-wide text-ink-2 uppercase">
        {title}
      </h3>
      {children}
    </section>
  );
}

export function FilterPanel({
  categories,
  brands,
  types,
  filters,
}: {
  categories: Category[];
  brands: Brand[];
  types: ProductType[];
  filters: CatalogFilters;
}) {
  // Counts follow the in-stock toggle, so the sidebar never promises 48 laptops
  // when the grid beside it can only show 5.
  const count = (inStock: number, total: number) =>
    filters.inStock ? inStock : total;

  /*
    The facets are computed over the whole catalogue, narrowed only by stock. So
    the moment another filter is active they stop matching the grid: with
    "Compatíveis" selected, TONER truthfully holds 7 products but clicking it
    yields 4.

    Computing every facet against every other active filter means the API
    recounting on each request. Until that is worth doing, a section shows its
    counts only while no filter outside that section is narrowing the results —
    a missing number is honest, a wrong one is not.
  */
  const narrowing = {
    q: Boolean(filters.q),
    place: Boolean(filters.category || filters.family),
    brand: Boolean(filters.brand),
    type: Boolean(filters.type),
    origin: filters.original !== undefined,
    photo: Boolean(filters.withImage),
    price: filters.minPrice !== undefined || filters.maxPrice !== undefined,
  };
  const exactFor = (own: keyof typeof narrowing) =>
    Object.entries(narrowing).every(([key, active]) => key === own || !active);

  const placeCount = exactFor("place");
  const brandCount = exactFor("brand");
  const typeCount = exactFor("type");

  const visibleCategories = categories.filter(
    (c) => count(c.productsInStock, c.products) > 0,
  );
  const visibleBrands = brands.filter(
    (b) => count(b.productsInStock, b.products) > 0,
  );
  const visibleTypes = types.filter(
    (ty) => count(ty.productsInStock, ty.products) > 0,
  );

  /* The origin toggle is only meaningful where consumables are in play. Showing
     "Originals / Compatibles" while someone browses laptops would offer a
     choice that silently empties the grid, because is_original is NULL on
     anything that is not a cartridge. */
  const cartridgeContext =
    filters.original !== undefined ||
    (filters.type
      ? ["TONER", "TINTEIRO", "FITA"].includes(filters.type.toUpperCase())
      : visibleTypes.some((ty) => ["TONER", "TINTEIRO"].includes(ty.productType)));

  // Price inputs post as a plain GET form, so the panel works with JavaScript off
  // and needs no client component. Other active filters ride along as hidden fields.
  const carried = toParams({
    ...filters,
    minPrice: undefined,
    maxPrice: undefined,
    page: 1,
  });

  /*
    Below `lg` this panel is around thirty rows tall — left expanded it pushes
    every product off the first screen, so on narrow viewports it starts collapsed
    and is always open from `lg` up.

    The toggle is a checkbox and a label rather than a client component: the panel
    stays server-rendered, works with JavaScript off, and costs no hydration. The
    trade-off is that the panel closes again on navigation — which on a phone is
    what you want anyway, since applying a filter should reveal the results.
  */
  return (
    <aside className="w-full lg:w-60 lg:shrink-0">
      <input type="checkbox" id="filters-toggle" className="peer sr-only" />
      <label
        htmlFor="filters-toggle"
        className="flex cursor-pointer items-center justify-between rounded-md border border-line-strong
                   px-3 py-2 text-sm font-medium select-none peer-focus-visible:outline-2
                   peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent
                   peer-checked:[&_span]:rotate-45
                   lg:hidden"
      >
        {t("filters.title")}
        {/* A plus that turns into a close cross when the panel is open. */}
        <span
          aria-hidden="true"
          className="text-lg leading-none text-ink-3 transition-transform"
        >
          +
        </span>
      </label>

      <div className="mt-4 hidden flex-col gap-6 peer-checked:flex lg:mt-0 lg:flex">
        <Section title={t("filters.availability")}>
          <Option
            href={hrefWith(filters, { inStock: true })}
            label={t("filters.inStockOnly")}
            active={filters.inStock}
          />
          <Option
            href={hrefWith(filters, { inStock: false })}
            label={t("filters.showAll")}
            active={!filters.inStock}
          />
        </Section>

        {/* Photography. Its own section rather than folded into availability:
            both narrow what is worth looking at, but they are different
            questions and mixing them in one list reads as one toggle.

            Turning it on also turns in-stock back on, because the storefront
            has to scan the whole matching set to filter by image and the
            out-of-stock catalogue is four times larger. Enforcing that in the
            link is honest; letting it silently truncate would not be. */}
        <Section title={t("filters.photos")}>
          <Option
            href={hrefWith(filters, { withImage: undefined })}
            label={t("filters.anyPhoto")}
            active={!filters.withImage}
          />
          <Option
            href={hrefWith(filters, { withImage: true, inStock: true })}
            label={t("filters.withPhoto")}
            active={Boolean(filters.withImage)}
          />
        </Section>

        {visibleTypes.length > 0 ? (
          <Section title={t("filters.productTypes")}>
            <Option
              href={hrefWith(filters, { type: undefined, original: undefined })}
              label={t("filters.allTypes")}
              active={!filters.type}
            />
            {visibleTypes.slice(0, TYPES_SHOWN).map((ty) => (
              <Option
                key={ty.productType}
                href={hrefWith(filters, {
                  type: filters.type === ty.productType ? undefined : ty.productType,
                })}
                label={ty.productType}
                count={typeCount ? count(ty.productsInStock, ty.products) : undefined}
                active={filters.type === ty.productType}
              />
            ))}

            {visibleTypes.length > TYPES_SHOWN ? (
              <details>
                <summary className="cursor-pointer list-none rounded px-2 py-1 text-sm text-ink-2 hover:bg-surface-2">
                  {t("filters.moreTypes")} ({visibleTypes.length - TYPES_SHOWN})
                </summary>
                <div className="mt-1 flex flex-col gap-0.5">
                  {visibleTypes.slice(TYPES_SHOWN).map((ty) => (
                    <Option
                      key={ty.productType}
                      href={hrefWith(filters, {
                        type: filters.type === ty.productType ? undefined : ty.productType,
                      })}
                      label={ty.productType}
                      count={typeCount ? count(ty.productsInStock, ty.products) : undefined}
                      active={filters.type === ty.productType}
                    />
                  ))}
                </div>
              </details>
            ) : null}
          </Section>
        ) : null}

        {/* Original vs compatible. 340 in-stock originals against 374
            compatibles, so this is the most consequential choice on the site —
            the same printer takes an 11.850 MT original or a 2.974 MT Protoner. */}
        {cartridgeContext ? (
          <Section title={t("filters.origin")}>
            <Option
              href={hrefWith(filters, { original: undefined })}
              label={t("filters.anyOrigin")}
              active={filters.original === undefined}
            />
            <Option
              href={hrefWith(filters, { original: true })}
              label={t("filters.originalOnly")}
              active={filters.original === true}
            />
            <Option
              href={hrefWith(filters, { original: false })}
              label={t("filters.compatibleOnly")}
              active={filters.original === false}
            />
          </Section>
        ) : null}

        <Section title={t("filters.categories")}>
          <Option
            href={hrefWith(filters, { category: undefined, family: undefined })}
            label={t("filters.allCategories")}
            count={
              placeCount
                ? visibleCategories.reduce(
                    (sum, c) => sum + count(c.productsInStock, c.products),
                    0,
                  )
                : undefined
            }
            active={!filters.category && !filters.family}
          />
          {visibleCategories.map((category) => {
            const selected = filters.category === category.code;
            return (
              <div key={category.code} className="flex flex-col gap-0.5">
                <Option
                  href={hrefWith(filters, {
                    category: category.code,
                    family: undefined,
                  })}
                  label={category.name ?? category.code}
                  count={placeCount ? count(category.productsInStock, category.products) : undefined}
                  active={selected && !filters.family}
                />
                {/* Children appear only for the open category — a flat list of every
                  family at once would be 29 rows of noise. */}
                {selected
                  ? category.families
                      .filter(
                        (family) =>
                          count(family.productsInStock, family.products) > 0,
                      )
                      .map((family) => (
                        <Option
                          key={family.code}
                          href={hrefWith(filters, {
                            category: category.code,
                            family: family.code,
                          })}
                          label={family.name ?? family.code}
                          count={placeCount ? count(family.productsInStock, family.products) : undefined}
                          active={filters.family === family.code}
                          indented
                        />
                      ))
                  : null}
              </div>
            );
          })}
        </Section>

        {visibleBrands.length > 0 ? (
          <Section title={t("filters.brands")}>
            {visibleBrands.slice(0, BRANDS_SHOWN).map((brand) => (
              <Option
                key={brand.brand}
                href={hrefWith(filters, {
                  brand:
                    filters.brand === brand.brand ? undefined : brand.brand,
                })}
                label={brand.brand}
                count={brandCount ? count(brand.productsInStock, brand.products) : undefined}
                active={filters.brand === brand.brand}
              />
            ))}

            {visibleBrands.length > BRANDS_SHOWN ? (
              <details className="group">
                <summary className="cursor-pointer list-none rounded px-2 py-1 text-sm text-ink-2 hover:bg-surface-2">
                  {t("filters.moreBrands")} (
                  {visibleBrands.length - BRANDS_SHOWN})
                </summary>
                <div className="mt-1 flex flex-col gap-0.5">
                  {visibleBrands.slice(BRANDS_SHOWN).map((brand) => (
                    <Option
                      key={brand.brand}
                      href={hrefWith(filters, {
                        brand:
                          filters.brand === brand.brand
                            ? undefined
                            : brand.brand,
                      })}
                      label={brand.brand}
                      count={count(brand.productsInStock, brand.products)}
                      active={filters.brand === brand.brand}
                    />
                  ))}
                </div>
              </details>
            ) : null}
          </Section>
        ) : null}

        <Section title={t("filters.price")}>
          <form
            action="/produtos"
            method="get"
            className="flex flex-col gap-2 px-2 pt-1"
          >
            {[...carried.entries()].map(([key, value]) => (
              <input key={key} type="hidden" name={key} value={value} />
            ))}
            <div className="flex items-center gap-2">
              <input
                type="number"
                name="minPrice"
                min={0}
                step="1"
                defaultValue={filters.minPrice ?? ""}
                aria-label={t("filters.priceMin")}
                placeholder={t("filters.priceMin")}
                className="w-full rounded border border-line-strong px-2 py-1 text-sm tabular-nums"
              />
              <span className="text-ink-3">–</span>
              <input
                type="number"
                name="maxPrice"
                min={0}
                step="1"
                defaultValue={filters.maxPrice ?? ""}
                aria-label={t("filters.priceMax")}
                placeholder={t("filters.priceMax")}
                className="w-full rounded border border-line-strong px-2 py-1 text-sm tabular-nums"
              />
            </div>
            <button
              type="submit"
              className="rounded border border-line-strong px-2 py-1 text-sm hover:border-brand"
            >
              {t("filters.apply")}
            </button>
          </form>
        </Section>
      </div>
    </aside>
  );
}