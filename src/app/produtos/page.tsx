import { redirect } from "next/navigation";
import { Suspense } from "react";

import { ActiveFilters } from "@/components/ActiveFilters";
import { FilterPanel } from "@/components/FilterPanel";
import { Pagination } from "@/components/Pagination";
import { ProductCard } from "@/components/ProductCard";
import { SearchBox } from "@/components/SearchBox";
import { SortSelect } from "@/components/SortSelect";
import { hasImage } from "@/lib/images";
import {
  ApiUnavailableError,
  listBrands,
  listCategories,
  listProducts,
  listProductTypes,
  type Product,
} from "@/lib/api";
import { parseFilters, toParams, type CatalogFilters, type RawSearchParams } from "@/lib/filters";
import { t, tn } from "@/lib/i18n";

const PAGE_SIZE = 24;
const IMAGE_SCAN_SIZE = 200;

async function photographedProducts(filters: CatalogFilters) {
  const query = { ...filters, inStock: true, pageSize: IMAGE_SCAN_SIZE };
  const first = await listProducts({ ...query, page: 1 });
  const pageCount = Math.ceil(first.total / IMAGE_SCAN_SIZE);
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, pageCount - 1) }, (_, index) =>
      listProducts({ ...query, page: index + 2 }),
    ),
  );
  const photographed: Product[] = [first, ...rest]
    .flatMap((page) => page.items)
    .filter((product) => hasImage(product.ref));
  const start = (filters.page - 1) * PAGE_SIZE;

  return {
    items: photographed.slice(start, start + PAGE_SIZE),
    page: filters.page,
    pageSize: PAGE_SIZE,
    hasMore: start + PAGE_SIZE < photographed.length,
    total: photographed.length,
  };
}

function Panel({ tone, title, body }: { tone: "empty" | "error"; title: string; body?: string }) {
  const styles =
    tone === "error"
      ? "border-amber-300 bg-amber-50 dark:border-amber-900 dark:bg-amber-950"
      : "border-dashed border-neutral-300 dark:border-neutral-700";

  return (
    <div className={`rounded-lg border px-6 py-16 text-center ${styles}`}>
      <p className="text-sm font-medium">{title}</p>
      {body ? <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">{body}</p> : null}
    </div>
  );
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const filters = parseFilters(await searchParams);

  let result;
  let categories;
  let brands;
  let types;

  try {
    // Facets and the page load together — they are independent queries and
    // serialising them would double the time to first paint for no reason.
    [result, categories, brands, types] = await Promise.all([
      filters.withImage
        ? photographedProducts(filters)
        : listProducts({ ...filters, pageSize: PAGE_SIZE }),
      listCategories(),
      listBrands(),
      listProductTypes(),
    ]);
  } catch (error) {
    if (error instanceof ApiUnavailableError) {
      return (
        <div className="flex flex-col gap-6">
          <Suspense>
            <SearchBox />
          </Suspense>
          <Panel tone="error" title={t("error.apiTitle")} body={t("error.apiBody")} />
        </div>
      );
    }
    throw error;
  }

  /*
    A page past the end — from a stale bookmark, or a filter that narrowed the
    results since the link was made — comes back empty with a real total. Showing
    "no products found" there is a lie, so send the customer to the last page that
    does exist rather than to a dead end.
  */
  if (result.items.length === 0 && filters.page > 1) {
    const lastPage = result.total > 0 ? Math.ceil(result.total / result.pageSize) : 1;
    const params = toParams({ ...filters, page: lastPage });
    redirect(params.size ? `/produtos?${params}` : "/produtos");
  }

  const category = categories.find((c) => c.code === filters.category);
  const family = category?.families.find((f) => f.code === filters.family);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Suspense>
          <SearchBox />
        </Suspense>
        <SortSelect filters={filters} />
      </div>

      <ActiveFilters
        filters={filters}
        categoryName={category?.name ?? undefined}
        familyName={family?.name ?? undefined}
      />

      <div className="flex flex-col gap-8 lg:flex-row">
        <FilterPanel
          categories={categories}
          brands={brands}
          types={types}
          filters={filters}
        />

        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <p className="text-sm font-medium tabular-nums">
              {tn("list.oneResult", "list.results", result.total)}
            </p>
            <p className="text-xs text-neutral-500 dark:text-neutral-500">
              {filters.inStock ? t("list.showingInStock") : t("list.showingAll")}
            </p>
          </div>

          {result.items.length === 0 ? (
            <Panel
              tone="empty"
              title={t("list.empty")}
              body={filters.withImage ? t("list.emptyNoPhoto") : filters.inStock ? t("filters.showAll") : t("list.emptyHint")}
            />
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {result.items.map((product) => (
                <li key={product.ref} className="contents">
                  <ProductCard product={product} />
                </li>
              ))}
            </ul>
          )}

          <Pagination
            page={result.page}
            hasMore={result.hasMore}
            total={result.total}
            pageSize={result.pageSize || PAGE_SIZE}
            params={toParams({ ...filters, page: 1 })}
          />
        </div>
      </div>
    </div>
  );
}
