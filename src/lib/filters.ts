import type { SortKey } from "@/lib/api";

/**
 * Filter state lives entirely in the URL. No client store, no context. A filtered
 * view is therefore shareable, bookmarkable, survives a refresh, and the back
 * button behaves the way a shopper expects — none of which is true of state held
 * in a component.
 */
export interface CatalogFilters {
  q?: string;
  /** A shop department slug — see lib/departments.ts. */
  dept?: string;
  /** PHC category code. Still honoured for old links; the sidebar uses `dept`. */
  category?: string;
  family?: string;
  /** Any of these brands. Empty means every brand. */
  brands: string[];
  /** Undefined means "the default", which is in-stock only. */
  inStock: boolean;
  minPrice?: number;
  maxPrice?: number;
  sort: SortKey;
  /** Any of these normalised product types, e.g. ["TONER"]. Empty means all. */
  types: string[];
  /**
   * true = originals only, false = compatibles only, undefined = both.
   * Deliberately three-valued rather than a boolean with a default: in stock there
   * are 340 originals and 374 compatibles, so picking a side would hide half the
   * shelf from someone who never touched the filter.
   */
  original?: boolean;
  /**
   * True to show only products that have a photograph.
   *
   * The database knows nothing about images — the manifest lives in the
   * storefront, reading `public/Produtos_Loja` — so this is evaluated in
   * `lib/catalog.ts` along with the other facets.
   */
  withImage?: boolean;
  page: number;
}

export type RawSearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  const trimmed = raw?.trim();
  return trimmed ? trimmed : undefined;
}

/** Repeated params (`brand=HP&brand=DELL`), de-duplicated, blanks dropped. */
function all(value: string | string[] | undefined): string[] {
  const raw = Array.isArray(value) ? value : value === undefined ? [] : [value];
  return [...new Set(raw.map((v) => v.trim()).filter(Boolean))];
}

function positiveNumber(value: string | string[] | undefined): number | undefined {
  const raw = first(value);
  if (raw === undefined) return undefined;
  const parsed = Number(raw.replace(",", "."));
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

const SORTS: SortKey[] = ["name", "price_asc", "price_desc", "newest"];

/** Only the two exact strings mean anything; everything else means "both". */
function tristate(value: string | string[] | undefined): boolean | undefined {
  const raw = first(value);
  if (raw === "true") return true;
  if (raw === "false") return false;
  return undefined;
}

export function parseFilters(params: RawSearchParams): CatalogFilters {
  const sort = first(params.sort) as SortKey | undefined;
  const page = Number.parseInt(first(params.page) ?? "1", 10);

  return {
    q: first(params.q),
    dept: first(params.dept),
    category: first(params.category),
    family: first(params.family),
    brands: all(params.brand),
    types: all(params.type),
    original: tristate(params.original),
    withImage: first(params.withImage) === "true" ? true : undefined,
    // Only an explicit "false" opens the whole catalogue. Anything else, including
    // a malformed value in a shared link, keeps the safe default.
    inStock: first(params.inStock) !== "false",
    minPrice: positiveNumber(params.minPrice),
    maxPrice: positiveNumber(params.maxPrice),
    sort: sort && SORTS.includes(sort) ? sort : "name",
    page: Number.isFinite(page) && page > 0 ? page : 1,
  };
}

/** Serialises filters back to a query string, omitting everything at its default. */
export function toParams(filters: Partial<CatalogFilters>): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.dept) params.set("dept", filters.dept);
  if (filters.category) params.set("category", filters.category);
  if (filters.family) params.set("family", filters.family);
  for (const brand of filters.brands ?? []) params.append("brand", brand);
  for (const type of filters.types ?? []) params.append("type", type);
  if (filters.original !== undefined) params.set("original", String(filters.original));
  if (filters.withImage) params.set("withImage", "true");
  if (filters.inStock === false) params.set("inStock", "false");
  if (filters.minPrice !== undefined) params.set("minPrice", String(filters.minPrice));
  if (filters.maxPrice !== undefined) params.set("maxPrice", String(filters.maxPrice));
  if (filters.sort && filters.sort !== "name") params.set("sort", filters.sort);
  if (filters.page && filters.page > 1) params.set("page", String(filters.page));
  return params;
}

/**
 * Builds a link that changes some filters and resets the page — because page 7 of
 * "all laptops" is meaningless once you have narrowed to Lenovo.
 */
export function hrefWith(
  current: CatalogFilters,
  changes: Partial<CatalogFilters>,
): string {
  const next = toParams({ ...current, ...changes, page: 1 });
  return next.size ? `/produtos?${next}` : "/produtos";
}

/** True when anything narrows the catalogue beyond the defaults. */
export function hasActiveFilters(filters: CatalogFilters): boolean {
  return Boolean(
    filters.q ||
      filters.dept ||
      filters.category ||
      filters.family ||
      filters.brands.length ||
      filters.types.length ||
      filters.withImage ||
      filters.original !== undefined ||
      filters.minPrice !== undefined ||
      filters.maxPrice !== undefined ||
      filters.inStock === false,
  );
}

/** Adds the value if absent, removes it if present — a checkbox in a link. */
export function toggle(list: string[], value: string): string[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}
