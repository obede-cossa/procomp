/**
 * Client for the PHC catalogue API.
 *
 * Everything here runs on the server — Next.js server components call these,
 * never the browser. That keeps the API off the public internet, removes CORS
 * from the picture entirely, and means the API's own address stays inside the
 * network.
 */

const BASE_URL = process.env.PHC_API_BASE_URL ?? "http://localhost:5000";

/** How long catalogue data is cached by Next. Availability is never cached. */
const CATALOGUE_REVALIDATE_SECONDS = 300;

export type AvailabilityBand = "Available" | "Low" | "Unavailable";

export type SortKey = "name" | "price_asc" | "price_desc" | "newest";

export interface Product {
  ref: string;
  name: string;
  brand?: string | null;
  familyCode?: string | null;
  familyName?: string | null;
  categoryCode?: string | null;
  unit?: string | null;
  barcode?: string | null;
  /** Final shop price in meticais. VAT inclusion varies per article. */
  price: number;
  originalPrice?: number;
  discountPercent?: number;
  /** Coarse, company-wide. The per-branch truth is in `availability`. */
  inStock: boolean;
  /** Normalised — TONER, TINTEIRO, PORTÁTIL… Null for about a quarter of the catalogue. */
  productType?: string | null;
  /**
   * True for an OEM cartridge, false for a compatible, null for anything that is not
   * a consumable. 340 in-stock originals against 374 compatibles, so this is the
   * decision the customer is actually making.
   */
  isOriginal?: boolean | null;
  /** PHC's own st.vaiwww flag. Shown for reference; never used to filter. */
  published?: boolean;
}

export interface ProductType {
  productType: string;
  products: number;
  productsInStock: number;
  minPrice: number;
  maxPrice: number;
}

export interface BranchAvailability {
  warehouseCode: string;
  warehouseName: string;
  band: AvailabilityBand;
  units?: number | null;
}

export interface ProductDetail {
  product: Product;
  availability: BranchAvailability[];
  campaignPickupLevel?: number | null;
}

export interface Family {
  code: string;
  name?: string | null;
  products: number;
  productsInStock: number;
}

export interface Category {
  code: string;
  name?: string | null;
  products: number;
  productsInStock: number;
  families: Family[];
}

export interface Brand {
  brand: string;
  products: number;
  productsInStock: number;
}

export interface Page<T> {
  items: T[];
  page: number;
  pageSize: number;
  hasMore: boolean;
  /** How many products the filter matched, not just how many are on this page. */
  total: number;
}

export interface Branch {
  warehouseCode: string;
  name: string;
  city?: string | null;
}

export class ApiUnavailableError extends Error {
  constructor(cause?: unknown) {
    super("The catalogue API could not be reached.");
    this.name = "ApiUnavailableError";
    this.cause = cause;
  }
}

async function get<T>(path: string, revalidate: number | false): Promise<T | null> {
  let response: Response;

  try {
    response = await fetch(`${BASE_URL}${path}`, {
      next: revalidate === false ? undefined : { revalidate },
      cache: revalidate === false ? "no-store" : undefined,
      headers: { Accept: "application/json" },
    });
  } catch (cause) {
    // The API being down is an expected operational state, not a bug. Callers
    // decide whether that means an empty grid or an error panel.
    throw new ApiUnavailableError(cause);
  }

  if (response.status === 404) return null;

  if (!response.ok) {
    throw new ApiUnavailableError(
      new Error(`${path} returned ${response.status} ${response.statusText}`),
    );
  }

  return (await response.json()) as T;
}

export interface ProductQuery {
  q?: string;
  category?: string;
  family?: string;
  brand?: string;
  /** Defaults to true on the API side. Pass false explicitly to browse everything. */
  inStock?: boolean;
  minPrice?: number;
  maxPrice?: number;
  sort?: SortKey;
  /** A normalised product type, e.g. "TONER". */
  type?: string;
  /** true = originals only, false = compatibles only, undefined = both. */
  original?: boolean;
  page?: number;
  pageSize?: number;
}

export function toSearchParams(query: ProductQuery): URLSearchParams {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.category) params.set("category", query.category);
  if (query.family) params.set("family", query.family);
  if (query.brand) params.set("brand", query.brand);
  if (query.inStock === false) params.set("inStock", "false");
  if (query.minPrice !== undefined) params.set("minPrice", String(query.minPrice));
  if (query.maxPrice !== undefined) params.set("maxPrice", String(query.maxPrice));
  if (query.sort && query.sort !== "name") params.set("sort", query.sort);
  if (query.type) params.set("type", query.type);
  if (query.original !== undefined) params.set("original", String(query.original));
  return params;
}

export async function listProducts(query: ProductQuery = {}): Promise<Page<Product>> {
  const params = toSearchParams(query);
  params.set("page", String(query.page ?? 1));
  params.set("pageSize", String(query.pageSize ?? 24));

  // Searches are not cached: the cache would otherwise fill with one entry per
  // thing anyone has ever typed.
  const revalidate = query.q ? false : CATALOGUE_REVALIDATE_SECONDS;

  const result = await get<Page<Product>>(`/catalog/products?${params}`, revalidate);
  return result ?? { items: [], page: 1, pageSize: query.pageSize ?? 24, hasMore: false, total: 0 };
}

export async function getProduct(productRef: string, fresh = false): Promise<ProductDetail | null> {
  return get<ProductDetail>(
    `/catalog/products/${encodeURIComponent(productRef)}`,
    fresh ? false : CATALOGUE_REVALIDATE_SECONDS,
  );
}

export async function listCategories(): Promise<Category[]> {
  return (await get<Category[]>("/catalog/categories", CATALOGUE_REVALIDATE_SECONDS)) ?? [];
}

export async function listBrands(): Promise<Brand[]> {
  return (await get<Brand[]>("/catalog/brands", CATALOGUE_REVALIDATE_SECONDS)) ?? [];
}

export async function listProductTypes(): Promise<ProductType[]> {
  return (
    (await get<ProductType[]>("/catalog/product-types", CATALOGUE_REVALIDATE_SECONDS)) ?? []
  );
}

export async function listBranches(): Promise<Branch[]> {
  return (await get<Branch[]>("/branches", CATALOGUE_REVALIDATE_SECONDS)) ?? [];
}
