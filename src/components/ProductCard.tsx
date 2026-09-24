import Link from "next/link";

import { ProductThumb } from "@/components/ProductThumb";
import type { Product } from "@/lib/api";
import { t } from "@/lib/i18n";
import { formatPrice, refToPath } from "@/lib/product";

/**
 * One card in the grid.
 *
 * Order is deliberate and follows what a customer decides in: what it is
 * (brand + name), whether they can have it today (availability), what it costs,
 * then the action. The reference sits last and small — it matters for the shop
 * counter, not for the choice.
 */
export function ProductCard({ product }: { product: Product }) {
  const consumable = product.isOriginal === true || product.isOriginal === false;

  return (
    <Link
      href={`/produtos/${refToPath(product.ref)}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-line bg-surface
                 transition-all hover:-translate-y-0.5 hover:border-line-strong hover:shadow-lg
                 hover:shadow-ink/5 focus-visible:outline-2 focus-visible:outline-offset-2
                 focus-visible:outline-accent"
    >
      <div className="relative border-b border-line">
        <ProductThumb
          name={product.name}
          productRef={product.ref}
          productType={product.productType}
        />

        <div className="absolute top-2 left-2 flex flex-col items-start gap-1">
          {/* On a cartridge this is the single most useful thing on the card. */}
          {consumable ? (
            <span
              className={[
                "rounded font-display text-[10px] font-bold tracking-wide uppercase",
                "px-1.5 py-0.5",
                product.isOriginal
                  ? "bg-brand text-on-brand"
                  : "bg-accent text-on-accent",
              ].join(" ")}
            >
              {product.isOriginal ? t("product.original") : t("product.compatible")}
            </span>
          ) : null}

          {/* Only when browsing the whole catalogue — in the default view every
              card is in stock and a badge on all of them would be noise. */}
          {!product.inStock ? (
            <span className="rounded bg-ink px-1.5 py-0.5 font-display text-[10px] font-bold tracking-wide text-page uppercase">
              {t("product.outOfStock")}
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-1.5 px-3 pt-2.5 pb-3">
        {product.brand ? (
          <span className="truncate font-display text-[10.5px] font-semibold tracking-[0.07em] text-ink-3 uppercase">
            {product.brand}
          </span>
        ) : null}

        {/* Descriptions run long and are often ALL CAPS; three lines then clip.
            The min-height keeps every card in a row the same shape whether the
            name takes one line or three. */}
        <h2 className="line-clamp-3 min-h-[3.96em] text-[13px] leading-snug font-medium">
          {product.name}
        </h2>

        {product.inStock ? (
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-ok-tint px-2 py-0.5 text-[11.5px] font-semibold text-ok">
            <span aria-hidden className="size-1.5 rounded-full bg-current" />
            {t("product.atCounter")}
          </span>
        ) : (
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-off-tint px-2 py-0.5 text-[11.5px] font-semibold text-off">
            <span aria-hidden className="size-1.5 rounded-full bg-current" />
            {t("product.onRequest")}
          </span>
        )}

        <p className="mt-auto pt-1.5 font-display text-[17px] font-extrabold tracking-tight tnum">
          {formatPrice(product.price)}
          {product.unit ? (
            <span className="ml-1 text-[11.5px] font-semibold text-ink-2">/ {product.unit}</span>
          ) : null}
        </p>

        <span className="font-mono text-[10.5px] text-ink-3">{product.ref}</span>

        {/* Not a nested <button> — the whole card is already a link, and a real
            button inside an anchor is invalid HTML and traps the keyboard. */}
        <span
          className="mt-1.5 w-full rounded-lg bg-brand py-2 text-center
                     font-display text-[12.5px] font-bold text-on-brand
                     group-hover:brightness-90"
        >
          {t("product.view")}
        </span>
      </div>
    </Link>
  );
}
