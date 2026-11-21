import { listProducts, type Product } from "@/lib/api";
import {
  DEPARTMENTS,
  NO_BRAND,
  OTHER_DEPARTMENT,
  departmentBySlug,
  departmentOf,
  typeLabel,
  type Department,
} from "@/lib/departments";
import type { CatalogFilters } from "@/lib/filters";
import { hasImage } from "@/lib/images";
import { formatUnits } from "@/lib/product";

/*
  Faceted browsing, computed in the storefront.

  The API's /brands and /product-types count the whole PHC catalogue, while the
  grid shows only the published range — 292 articles against 5.7 thousand. Those
  counts could never match the grid, and they cannot answer "which brands are
  there inside Laptops", which is the question the sidebar now asks.

  So the page fetches the full matching set once — narrowed only by what the API
  must decide (search text, stock, sort, PHC category) — and everything else is
  filtered here, where every facet can be counted against every other active
  filter. That is how the big shops behave: pick HP and the price ranges recount;
  pick a price and the brand list recounts.

  At a few hundred products this is three requests of 100, cached for five
  minutes. The page cap below keeps a future "publish everything" from turning a
  page view into a hundred round trips without anyone noticing.
*/
const API_PAGE_SIZE = 100;
const MAX_API_PAGES = 60;

export async function listPublishedProducts(filters: Pick<CatalogFilters, "q" | "category" | "family" | "inStock" | "sort">): Promise<Product[]> {
  const query = {
    q: filters.q,
    category: filters.category,
    family: filters.family,
    inStock: filters.inStock,
    sort: filters.sort,
    pageSize: API_PAGE_SIZE,
  };
  const first = await listProducts({ ...query, page: 1 });
  const pageCount = Math.min(MAX_API_PAGES, Math.ceil(first.total / first.pageSize));
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, pageCount - 1) }, (_, index) =>
      listProducts({ ...query, page: index + 2 }),
    ),
  );
  return [first, ...rest].flatMap((page) => page.items);
}

export function brandOf(product: Product): string {
  return product.brand?.trim() || NO_BRAND;
}

/* ------------------------------------------------------------------ prices */

export interface PriceBand {
  min?: number;
  max?: number;
  label: string;
  count: number;
}

/* Meticais. Picked to split this shop's stock into useful handfuls: cables
   and mice, cartridges, speakers and phones, laptops, the premium end. */
const PRICE_EDGES = [1_000, 5_000, 20_000, 50_000, 100_000];

function priceBands(): Omit<PriceBand, "count">[] {
  const bands: Omit<PriceBand, "count">[] = [
    { max: PRICE_EDGES[0], label: `Até ${formatUnits(PRICE_EDGES[0])} MT` },
  ];
  for (let i = 0; i < PRICE_EDGES.length - 1; i += 1) {
    bands.push({
      min: PRICE_EDGES[i],
      max: PRICE_EDGES[i + 1],
      label: `${formatUnits(PRICE_EDGES[i])} – ${formatUnits(PRICE_EDGES[i + 1])} MT`,
    });
  }
  const top = PRICE_EDGES[PRICE_EDGES.length - 1];
  bands.push({ min: top, label: `Mais de ${formatUnits(top)} MT` });
  return bands;
}

/* ------------------------------------------------------------------ facets */

export interface Count<T = string> {
  value: T;
  label: string;
  count: number;
}

export interface DepartmentFacet {
  department: Department;
  count: number;
  /** The brands inside this department, most stocked first. */
  brands: Count[];
}

export interface CatalogView {
  items: Product[];
  page: number;
  pageSize: number;
  hasMore: boolean;
  total: number;
  /** The department being browsed — explicit, or implied by the chosen types. */
  department?: Department;
  facets: {
    departments: DepartmentFacet[];
    /** Product types inside the active department. Empty without one. */
    types: Count[];
    brands: Count[];
    prices: PriceBand[];
    /** Null when no cartridge is in view — the choice would mean nothing. */
    origin: { original: number; compatible: number } | null;
    withImage: number;
  };
}

function tally<T>(items: T[], key: (item: T) => string): Map<string, number> {
  const counts = new Map<string, number>();
  for (const item of items) {
    const k = key(item);
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  return counts;
}

function sortedCounts(counts: Map<string, number>, label: (value: string) => string): Count[] {
  return [...counts.entries()]
    .map(([value, count]) => ({ value, label: label(value), count }))
    .sort(
      (a, b) =>
        // "No brand" always sinks, however many products carry it.
        Number(a.value === NO_BRAND) - Number(b.value === NO_BRAND) ||
        b.count - a.count ||
        a.label.localeCompare(b.label, "pt"),
    );
}

/** The department a set of type filters points at, when they all agree. */
function impliedDepartment(types: string[]): Department | undefined {
  if (types.length === 0) return undefined;
  const found = new Set(types.map((type) => departmentOf(type)));
  return found.size === 1 ? [...found][0] : undefined;
}

export async function browseCatalog(
  filters: CatalogFilters,
  pageSize: number,
): Promise<CatalogView> {
  const base = await listPublishedProducts(filters);

  // An unknown slug (an old or mistyped link) is ignored rather than emptying the grid.
  const chosen = departmentBySlug(filters.dept);
  const department = chosen ?? impliedDepartment(filters.types);
  const types = new Set(filters.types.map((type) => type.toUpperCase()));
  const brands = new Set(filters.brands);

  /*
    One predicate per facet. A facet's own counts use every predicate except its
    own — otherwise ticking HP would make every other brand read zero, and the
    customer could never widen the choice from the list itself.
  */
  const is = {
    dept: (p: Product) => !chosen || departmentOf(p.productType) === chosen,
    type: (p: Product) => types.size === 0 || types.has((p.productType ?? "").toUpperCase()),
    brand: (p: Product) => brands.size === 0 || brands.has(brandOf(p)),
    origin: (p: Product) =>
      filters.original === undefined || p.isOriginal === filters.original,
    price: (p: Product) =>
      (filters.minPrice === undefined || p.price >= filters.minPrice) &&
      (filters.maxPrice === undefined || p.price <= filters.maxPrice),
    image: (p: Product) => !filters.withImage || hasImage(p.ref),
  };
  type Facet = keyof typeof is;
  const except = (...skip: Facet[]) =>
    base.filter((p) =>
      (Object.keys(is) as Facet[]).every((facet) => skip.includes(facet) || is[facet](p)),
    );

  // Switching department clears type, brand and origin (see FilterPanel), so the
  // department list is counted as it would be after the switch.
  const forDepartments = except("dept", "type", "brand", "origin");
  const byDepartment = new Map<Department, Product[]>();
  for (const product of forDepartments) {
    const d = departmentOf(product.productType);
    byDepartment.set(d, [...(byDepartment.get(d) ?? []), product]);
  }
  const departments = [...DEPARTMENTS, OTHER_DEPARTMENT]
    .filter((d) => byDepartment.has(d))
    .map((d) => {
      const products = byDepartment.get(d)!;
      return {
        department: d,
        count: products.length,
        brands: sortedCounts(tally(products, brandOf), (b) => b),
      };
    });

  const types_ = department
    ? sortedCounts(
        tally(
          except("type").filter((p) => departmentOf(p.productType) === department),
          (p) => (p.productType ?? "").toUpperCase(),
        ),
        typeLabel,
      ).filter((c) => c.value !== "")
    : [];

  const forOrigin = except("origin");
  const original = forOrigin.filter((p) => p.isOriginal === true).length;
  const compatible = forOrigin.filter((p) => p.isOriginal === false).length;

  const forPrices = except("price");
  const prices = priceBands()
    .map((band) => ({
      ...band,
      count: forPrices.filter(
        (p) =>
          (band.min === undefined || p.price >= band.min) &&
          (band.max === undefined || p.price <= band.max),
      ).length,
    }))
    .filter((band) => band.count > 0);

  const matching = except();
  const start = (filters.page - 1) * pageSize;

  return {
    items: matching.slice(start, start + pageSize),
    page: filters.page,
    pageSize,
    hasMore: start + pageSize < matching.length,
    total: matching.length,
    department,
    facets: {
      departments,
      types: types_,
      brands: sortedCounts(tally(except("brand"), brandOf), (b) => b),
      prices,
      origin:
        original + compatible > 0 || filters.original !== undefined
          ? { original, compatible }
          : null,
      withImage: except("image").filter((p) => hasImage(p.ref)).length,
    },
  };
}

