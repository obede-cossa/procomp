import Link from "next/link";
import { redirect } from "next/navigation";
import { CatalogSkeleton } from "@/components/CatalogSkeleton";
import { Suspense } from "react";

import { ActiveFilters } from "@/components/ActiveFilters";
import { FilterPanel } from "@/components/FilterPanel";
import { Pagination } from "@/components/Pagination";
import { ProductCard } from "@/components/ProductCard";
import { QuickFilters } from "@/components/QuickFilters";
import { SearchBox } from "@/components/SearchBox";
import { SortSelect } from "@/components/SortSelect";
import { ApiUnavailableError, listCategories } from "@/lib/api";
import { browseCatalog } from "@/lib/catalog";
import { hrefWith, parseFilters, toParams, type RawSearchParams } from "@/lib/filters";
import { t, tn } from "@/lib/i18n";

const PAGE_SIZE = 24;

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
  const params = await searchParams;
  return <Suspense key={JSON.stringify(params)} fallback={<CatalogSkeleton />}>
    <CatalogResults params={params} />
  </Suspense>;
}

async function CatalogResults({ params }: { params: RawSearchParams }) {
  const filters = parseFilters(params);

  let result;
  let categories;

  try {
    // PHC categories are only needed to name an old ?category= link.
    [result, categories] = await Promise.all([
      browseCatalog(filters, PAGE_SIZE),
      filters.category || filters.family ? listCategories() : Promise.resolve([]),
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
  const department = result.department;

  const heading = department
    ? filters.brands.length === 1
      ? `${department.name} ${filters.brands[0]}`
      : department.name
    : filters.q
      ? `${t("search.resultsFor")} “${filters.q}”`
      : filters.brands.length === 1
        ? filters.brands[0]
        : t("list.allProducts");

  /* An empty grid should always offer a way out that is not the back button:
     widen the narrowest thing first, then everything. */
  const escapes: Array<{ href: string; label: string }> = [];
  if (filters.brands.length > 0 && department) {
    escapes.push({
      href: hrefWith(filters, { brands: [] }),
      label: t("list.allBrandsIn").replace("{d}", department.name),
    });
  }
  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    escapes.push({
      href: hrefWith(filters, { minPrice: undefined, maxPrice: undefined }),
      label: t("list.anyPrice"),
    });
  }
  if (filters.inStock) {
    escapes.push({ href: hrefWith(filters, { inStock: false }), label: t("list.includeOutOfStock") });
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <nav
          aria-label={t("product.breadcrumb")}
          className="flex flex-wrap items-center gap-1 text-xs text-ink-3"
        >
          <Link href="/" className="hover:text-ink hover:underline">
            {t("nav.home")}
          </Link>
          <span aria-hidden>›</span>
          <Link href="/produtos" className="hover:text-ink hover:underline">
            {t("nav.products")}
          </Link>
          {department ? (
            <>
              <span aria-hidden>›</span>
              <Link
                href={`/produtos?dept=${department.slug}`}
                className="hover:text-ink hover:underline"
              >
                {department.name}
              </Link>
            </>
          ) : null}
        </nav>
        <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">{heading}</h1>
      </div>

      <QuickFilters filters={filters} view={result} />

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8">
        <FilterPanel filters={filters} view={result} />

        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <p className="text-sm font-semibold tabular-nums">
                {tn("list.oneResult", "list.results", result.total)}
              </p>
              <p className="text-xs text-ink-3">
                {filters.inStock ? t("list.showingInStock") : t("list.showingAll")}
              </p>
            </div>
            <SortSelect filters={filters} />
          </div>

          <ActiveFilters
            filters={filters}
            categoryName={category?.name ?? undefined}
            familyName={family?.name ?? undefined}
          />

          {result.items.length === 0 ? (
            <div className="flex flex-col items-center gap-4 rounded-lg border border-dashed border-line-strong px-6 py-14 text-center">
              <div>
                <p className="text-sm font-medium">{t("list.empty")}</p>
                <p className="mt-1 text-sm text-ink-3">
                  {filters.withImage ? t("list.emptyNoPhoto") : t("list.emptyTry")}
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                {escapes.map((escape) => (
                  <Link
                    key={escape.href}
                    href={escape.href}
                    className="rounded-full border border-line-strong px-3 py-1.5 text-sm hover:border-brand"
                  >
                    {escape.label}
                  </Link>
                ))}
                <Link
                  href="/produtos"
                  className="rounded-full bg-brand px-3 py-1.5 text-sm text-white"
                >
                  {t("filters.clearAll")}
                </Link>
              </div>
            </div>
          ) : (
            <ul className="bf-grid grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {result.items.map((product) => (
                <li key={product.ref}>
                  <ProductCard product={product} />
                </li>
              ))}
            </ul>
          )}

          <Pagination
            page={result.page}
            hasMore={result.hasMore}
            total={result.total}
            pageSize={result.pageSize}
            params={toParams({ ...filters, page: 1 })}
          />
        </div>
      </div>
    </div>
  );
}
