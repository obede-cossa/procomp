import Link from "next/link";

import { HomeHero } from "@/components/HomeHero";
import type { HeroProduct } from "@/components/HomeHero";
import { HomeProductRail } from "@/components/HomeProductRail";
import { Icon, iconForType } from "@/components/Icon";
import { ProductCard } from "@/components/ProductCard";
import {
  ApiUnavailableError,
  listProducts,
  listProductTypes,
  type Product,
  type ProductType,
} from "@/lib/api";
import { t } from "@/lib/i18n";
import { imageFor } from "@/lib/images";
import { formatPrice, refToPath } from "@/lib/product";

/**
 * The landing page.
 *
 * Until now `/` was a second copy of the catalogue listing, which is why the
 * photographed-only filter appeared not to work: the newer code lived here and
 * the link went to /produtos, which still had the old version. The listing now
 * lives at /produtos alone, and this is a landing page.
 *
 * Everything on it is real: the counts come from the same facet views the
 * sidebar uses, and the grid is the first twelve articles the shop publishes.
 * No curated "featured" table exists in PHC and inventing one here would be a
 * number nobody could maintain.
 */

const RAIL_TYPES = 8;
const FETCH_SIZE = 24;

function TypeRail({ types }: { types: ProductType[] }) {
  if (types.length === 0) return null;

  return (
    <section>
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="font-display text-lg font-bold tracking-tight">{t("home.browseTypes")}</h2>
        <Link href="/produtos" className="text-[13.5px] font-semibold text-brand-ink">
          {t("home.seeAll")}
        </Link>
      </div>

      <ul className="category-grid grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-8">
        {types.map((type) => (
          <li key={type.productType} className="contents">
            <Link
              href={`/produtos?type=${encodeURIComponent(type.productType)}`}
              className="flex flex-col items-center gap-1.5 rounded-xl border border-brand-line bg-brand-tint
                         px-2.5 py-3.5 text-center transition-all hover:-translate-y-0.5
                         hover:border-brand hover:bg-brand hover:text-on-brand"
            >
              <span className="text-brand-ink">
                <Icon name={iconForType(type.productType)} className="size-7" strokeWidth={1.5} />
              </span>
              <span className="text-[12.5px] leading-tight font-semibold">{type.productType}</span>
              <span className="text-[11px] text-ink-3 tnum">
                {type.productsInStock} {t("home.itemsShort")}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Promises() {
  const items = [
    { icon: "tag", title: t("home.p1Title"), body: t("home.p1Body") } as const,
    { icon: "printer", title: t("home.p2Title"), body: t("home.p2Body") } as const,
    { icon: "clock", title: t("home.p3Title"), body: t("home.p3Body") } as const,
  ];

  return (
    <section className="grid gap-5 overflow-hidden rounded-2xl border border-accent/25 bg-[linear-gradient(120deg,var(--surface),var(--accent-tint))] p-6 shadow-lg shadow-accent/5 sm:grid-cols-3">
      {items.map((item) => (
        <div key={item.title} className="flex items-start gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-brand-tint text-brand-ink">
            <Icon name={item.icon} className="size-[18px]" />
          </span>
          <div className="min-w-0">
            <h3 className="font-display text-[14.5px] font-semibold">{item.title}</h3>
            <p className="mt-0.5 text-[13px] text-ink-2">{item.body}</p>
          </div>
        </div>
      ))}
    </section>
  );
}

export default async function HomePage() {
  let types: ProductType[] = [];
  let products: Product[] = [];
  let featured: HeroProduct[] = [];

  try {
    const [typeList, page] = await Promise.all([
      listProductTypes(),
      listProducts({ inStock: true, page: 1, pageSize: FETCH_SIZE }),
    ]);
    types = typeList.filter((type) => type.productsInStock > 0).slice(0, RAIL_TYPES);
    products = page.items.slice(0, 16);
    featured = page.items.flatMap((product) => {
      const image = imageFor(product.ref);
      return image
        ? [{
            ref: product.ref,
            name: product.name,
            brand: product.brand || product.productType || "ProComputers",
            price: formatPrice(product.price),
            image,
            href: `/produtos/${refToPath(product.ref)}`,
          }]
        : [];
    }).slice(0, 5);
  } catch (error) {
    if (!(error instanceof ApiUnavailableError)) throw error;
    // The hero and the promises are static copy and still say something useful
    // with the API down; the grid below simply does not render.
  }

  return (
    <div className="flex flex-col gap-8">
      <HomeHero products={featured} />

      {products.length > 0 ? (
        <section className="-mx-4 overflow-hidden px-4">
          <div className="mb-1 flex items-end justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold tracking-[.12em] text-accent-ink uppercase">A acontecer agora</p>
              <h2 className="font-display text-xl font-extrabold tracking-tight">Produtos a passar na montra</h2>
            </div>
            <Link href="/produtos" className="shrink-0 text-[13px] font-bold text-brand-ink">Ver todos</Link>
          </div>
          <HomeProductRail products={products.slice(0, 8)} />
        </section>
      ) : null}

      <TypeRail types={types} />

      {products.length > 0 ? (
        <section>
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <h2 className="font-display text-lg font-bold tracking-tight">{t("home.inStockTitle")}</h2>
            <Link href="/produtos" className="text-[13.5px] font-semibold text-brand-ink">
              {t("home.seeAll")}
            </Link>
          </div>

          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {products.slice(0, 8).map((product) => (
              <li key={product.ref} className="contents">
                <ProductCard product={product} />
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <div className="rounded-xl border border-dashed border-line-strong bg-surface px-6 py-14 text-center">
          <p className="font-display text-sm font-semibold">{t("error.apiTitle")}</p>
          <p className="mt-1.5 text-sm text-ink-2">{t("error.apiBody")}</p>
        </div>
      )}

      <Promises />
    </div>
  );
}
