import Link from "next/link";
import { SetupPack } from "@/components/SetupPack";
import { recommendSetup } from "@/lib/setup-recommendation";
import { stockSummary } from "@/lib/stock";
import { imageFor } from "@/lib/images";
import { ProductPrice } from "@/components/ProductPrice";
import { notFound } from "next/navigation";

import { AlternativeCard } from "@/components/AlternativeCard";
import { AddToCart } from "@/components/AddToCart";
import { AvailabilityBadge } from "@/components/AvailabilityBadge";
import { ProductGallery } from "@/components/ProductGallery";
import { RelatedSection } from "@/components/RelatedSection";
import { ApiUnavailableError, getProduct } from "@/lib/api";
import { t } from "@/lib/i18n";
import { formatPrice, formatUnits, pathToRef } from "@/lib/product";
import { getRelated, NO_RELATED } from "@/lib/related";

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 border-t border-line py-2">
      <dt className="text-[11px] tracking-wide text-ink-2 uppercase">
        {label}
      </dt>
      <dd className="font-mono text-sm text-ink">{value}</dd>
    </div>
  );
}

/** Where to go next when this product turns out not to be the one. */
function ExploreChip({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="rounded-full border border-line bg-surface px-3.5 py-1.5 text-[13px] font-medium
                 text-ink-2 transition-colors hover:border-brand hover:text-brand-ink"
    >
      {label}
    </Link>
  );
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ ref: string[] }>;
}) {
  const { ref: segments } = await params;
  const productRef = pathToRef(segments);

  let detail;
  try {
    detail = await getProduct(productRef);
  } catch (error) {
    if (error instanceof ApiUnavailableError) {
      return (
        <div className="rounded-lg border border-warn/40 bg-warn-tint px-6 py-10 text-center">
          <p className="text-sm font-medium text-warn">
            {t("error.apiTitle")}
          </p>
          <p className="mt-1 text-sm text-warn">{t("error.apiBody")}</p>
        </div>
      );
    }
    throw error;
  }

  if (!detail) notFound();

  const { product, availability } = detail;
  const consumable = product.isOriginal === true || product.isOriginal === false;

  /*
    Fetched after the product, not with it — the queries need its price, type and
    brand. And allowed to fail on their own: a suggestion rail that cannot load
    must not take down the page the customer actually asked for.
  */
  const packPromise = recommendSetup(product).catch(() => null);
  let related = NO_RELATED;
  try {
    related = await getRelated(product);
  } catch {
    // Keep NO_RELATED. Every block below renders conditionally.
  }

  const pack = await packPromise;
  const stock = stockSummary(product.inStock, availability);
  const typeHref = product.productType
    ? `/produtos?type=${encodeURIComponent(product.productType)}`
    : null;
  const brandHref = product.brand ? `/produtos?brand=${encodeURIComponent(product.brand)}` : null;

  return (
    <article className="flex flex-col gap-10">
      {/* A breadcrumb rather than a back link: every step is somewhere a
          customer might actually want to go, which is the whole point of not
          dying on this page. */}
      <nav
        aria-label={t("product.breadcrumb")}
        className="flex flex-wrap items-center gap-1.5 text-[13px] text-ink-2"
      >
        <Link href="/produtos" className="hover:text-ink">
          {t("list.title")}
        </Link>
        {typeHref ? (
          <>
            <span aria-hidden className="text-ink-3">/</span>
            <Link href={typeHref} className="hover:text-ink">
              {product.productType}
            </Link>
          </>
        ) : null}
        <span aria-hidden className="text-ink-3">/</span>
        <span className="truncate font-medium text-ink">{product.ref}</span>
      </nav>

      {/* Out of scope for this change, but it was broken: the arbitrary grid
          template carries commas and never made it into the stylesheet, so this
          row has always rendered as one stacked column. Flex has no such
          failure mode. Revert this one line if you would rather keep it. */}
      <div className="flex flex-col gap-8 md:flex-row md:items-start">
        <div className="w-full shrink-0 md:w-[18rem]">
          <ProductGallery
            name={product.name}
            productRef={product.ref}
            productType={product.productType}
          />
        </div>

        {/* min-w-0, or a long PHC description stretches the row instead of wrapping. */}
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {product.brand ? (
              <span className="text-xs font-semibold tracking-wide text-ink-2 uppercase">
                {product.brand}
              </span>
            ) : null}
            {/* Product type before family: "TONER" means something to a
                customer, "COMPATIVEL" or "ACESSÓRIOS" does not. */}
            {product.productType ?? product.familyName ? (
              <span className="text-xs font-medium tracking-wide text-ink-2 uppercase">
                {product.productType ?? product.familyName}
              </span>
            ) : null}
          </div>

          <h1 className="text-xl leading-snug font-semibold text-balance">{product.name}</h1>

          {/*
            The single most important thing on a cartridge page. The same
            printer takes an 11.850 MT original or a 2.974 MT compatible, and
            until now nothing on this page said which one the customer was
            looking at. The hint line spells it out rather than trusting a
            one-word badge to carry it.
          */}
          {product.isOriginal === true || product.isOriginal === false ? (
            <div className="flex flex-wrap items-baseline gap-2">
              <span
                className={["rounded px-2 py-0.5 text-xs font-semibold tracking-wide uppercase",
                  product.isOriginal
                    ? "bg-brand-tint text-ok"
                    : "bg-accent-tint text-accent-ink",
                ].join(" ")}
              >
                {product.isOriginal ? t("product.original") : t("product.compatible")}
              </span>
              <span className="text-xs text-ink-2">
                {product.isOriginal ? t("product.originalHint") : t("product.compatibleHint")}
              </span>
            </div>
          ) : null}

          <p className="text-2xl font-semibold tabular-nums"><ProductPrice product={product} detail /></p>



          {/* "Too expensive? Try this." Immediately under the price, because
              that is where the objection forms. */}
          {related.alternative ? (
            <AlternativeCard
              alternative={related.alternative}
              viewingOriginal={product.isOriginal === true}
            />
          ) : null}

          <dl className="max-w-sm">
            <Field label={t("product.reference")} value={product.ref} />
            {product.barcode ? (
              <Field label={t("product.barcode")} value={product.barcode} />
            ) : null}
            {product.unit ? <Field label={t("product.unit")} value={product.unit} /> : null}
            {product.familyCode ? (
              <Field label={t("product.family")} value={product.familyCode} />
            ) : null}
          </dl>
        </div>
      </div>

      {pack && <SetupPack products={pack.map(p => ({ ...p, photo: imageFor(p.ref) || undefined }))} />}
      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold tracking-wide uppercase">
          {t("availability.title")}
        </h2>

        <p className={product.inStock ? "stock-pill" : "text-sm text-ink-2"}>{stock.label}</p>
        {availability.length > 0 && (
          <ul className="flex flex-col gap-2">
            {availability.map((branch) => (
              <li
                key={branch.warehouseCode}
                className="flex flex-wrap items-center justify-between gap-3 rounded-md
                           border border-line bg-surface px-4 py-3"
              >
                <span className="text-sm font-medium">{branch.warehouseName}</span>
                <span className="flex items-center gap-3">
                  {typeof branch.units === "number" && branch.units > 0 ? (
                    <span className="text-xs text-ink-2 tabular-nums">
                      {formatUnits(branch.units)} {t("availability.units")}
                    </span>
                  ) : null}
                  <AvailabilityBadge band={branch.band} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <RelatedSection
        title={t("related.colours")}
        subtitle={t("related.coloursBody")}
        products={related.colours}
      />

      <RelatedSection
        title={t("related.cheaper")}
        subtitle={t("related.cheaperBody")}
        products={related.cheaper}
      />

      <RelatedSection
        title={
          product.productType
            ? t("related.moreOf").replace("{t}", product.productType)
            : t("related.more")
        }
        products={related.sameType}
        seeAllHref={typeHref ?? "/produtos"}
        seeAllLabel={t("home.seeAll")}
      />

      {/* The last thing on the page is a way off it, rather than a dead end. */}
      <section className="rounded-2xl border border-line bg-surface p-5">
        <h2 className="mb-3 font-display text-[15px] font-semibold">
          {t("related.keepLooking")}
        </h2>
        <div className="flex flex-wrap gap-2">
          {typeHref ? (
            <ExploreChip
              href={typeHref}
              label={`${t("related.allOf")} ${product.productType}`}
            />
          ) : null}
          {brandHref ? <ExploreChip href={brandHref} label={product.brand ?? ""} /> : null}
          {consumable ? (
            <>
              <ExploreChip
                href="/produtos?type=TONER&original=false"
                label={t("related.allCompatibles")}
              />
              <ExploreChip
                href="/produtos?type=TONER&original=true"
                label={t("related.allOriginals")}
              />
            </>
          ) : null}
          <ExploreChip href="/produtos?withImage=true" label={t("related.photographed")} />
          <ExploreChip href="/produtos" label={t("nav.allProducts")} />
        </div>
      </section>
      <aside aria-label="Reservar artigo" className="bf-buybar">
        <div className="min-w-0"><span className="hidden truncate text-xs text-ink-2 sm:block">{product.name}</span>
          <strong className="whitespace-nowrap font-display text-lg tnum">{formatPrice(product.price)}</strong></div>
          <AddToCart
            productRef={product.ref}
            name={product.name}
            price={product.price}
            brand={product.brand}
          />
      </aside>
    </article>
  );
}
