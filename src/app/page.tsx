import Link from "next/link";
import { BlackFridayBanner } from "@/components/BlackFridayBanner";

import { listPublishedProducts } from "@/lib/catalog";
import { HomeProductRail } from "@/components/HomeProductRail";
import { FlashDeals } from "@/components/FlashDeals";
import { ShopCategories } from "@/components/ShopCategories";
import { Icon } from "@/components/Icon";
import { ProductCard } from "@/components/ProductCard";
import {
  ApiUnavailableError,
  type Product,
} from "@/lib/api";
import { t } from "@/lib/i18n";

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
  let products: Product[] = [];
  let offers: Product[] = [];
  let catalogUnavailable = false;

  try {
    const catalog = await listPublishedProducts({ inStock: true, sort: "name" });
    offers = catalog.filter(p => (p.discountPercent ?? 0) > 0 && p.originalPrice != null && p.originalPrice > p.price)
      .sort((a, b) => (b.discountPercent ?? 0) - (a.discountPercent ?? 0));
    products = catalog;
  } catch (error) {
    if (!(error instanceof ApiUnavailableError)) throw error;
    catalogUnavailable = true;
  }

  return (
    <div className="flex flex-col gap-8">
      <BlackFridayBanner offers={offers} products={products} />
      {offers.length > 0 && <FlashDeals products={offers.slice(0, 3)} />}
      <ShopCategories products={products} />
      <section id="ofertas" aria-labelledby="ofertas-titulo" className="bf-shelf">
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-4">
          <h2 id="ofertas-titulo" className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">Ofertas Black Friday</h2>
          {offers.length > 0 && <span className="text-sm text-ink-2">{offers.length} {offers.length === 1 ? "artigo em promoção" : "artigos em promoção"}</span>}
        </div>
        {offers.length ? (
          <ul className="bf-grid grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {offers.map(product => <li key={product.ref}><ProductCard product={product} /></li>)}
          </ul>
        ) : <p role="status" className="text-sm text-ink-2">{catalogUnavailable ? "Não foi possível carregar as ofertas." : "De momento não há artigos em promoção disponíveis."}</p>}
      </section>

      {products.length > 0 ? (
        <section className="-mx-4 overflow-hidden px-4">
          <div className="mb-1 flex items-end justify-between gap-3">
            <div>
              
              <h2 className="font-display text-xl font-extrabold tracking-tight">Na montra</h2>
            </div>
            <Link href="/produtos" className="shrink-0 text-[13px] font-bold text-brand-ink">Ver todos</Link>
          </div>
          <HomeProductRail products={products.slice(0, 8)} />
        </section>
      ) : null}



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
