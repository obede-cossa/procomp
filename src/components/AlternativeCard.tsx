import Link from "next/link";
import { ProductPrice } from "@/components/ProductPrice";
import { CompareControl } from "@/components/CompareProducts";
import { imageFor } from "@/lib/images";

import { Icon } from "@/components/Icon";
import { ProductThumb } from "@/components/ProductThumb";
import { t } from "@/lib/i18n";
import { formatPrice, refToPath } from "@/lib/product";
import type { Alternative } from "@/lib/related";

/**
 * "Too expensive? Try this."
 *
 * The one block on the page that earns its place by arithmetic rather than by
 * taste: `OTOHPCF283A` and `PTOHPCF283A` are the same cartridge, so the saving
 * is a subtraction, not a suggestion. Four out of five cartridges at the
 * counter are compatibles, which makes this the most common decision a customer
 * on this page is actually making.
 *
 * It reads in both directions. Looking at the original, it offers the cheaper
 * compatible. Looking at the compatible, it offers the manufacturer's own —
 * and says it costs more, because hiding that is how a shop loses an argument
 * at the counter.
 */
export function AlternativeCard({
  alternative,
  viewingOriginal,
}: {
  alternative: Alternative;
  viewingOriginal: boolean;
}) {
  const { product, difference, percent } = alternative;
  const cheaper = difference < 0;

  const title = cheaper ? t("related.tooExpensive") : t("related.preferOriginal");
  const body = cheaper
    ? t("related.sameCartridgeCheaper").replace("{n}", String(percent))
    : t("related.sameCartridgeDearer").replace("{n}", String(percent));

  return (
    <aside
      className={[
        "rounded-2xl border p-3.5",
        cheaper ? "border-brand-line bg-brand-tint" : "border-accent/30 bg-accent-tint",
      ].join(" ")}
    >
      <p
        className={[
          "mb-2.5 flex items-center gap-1.5 font-display text-[13px] font-bold",
          cheaper ? "text-brand-ink" : "text-accent-ink",
        ].join(" ")}
      >
        <Icon name="tag" className="size-4" strokeWidth={2} />
        {title}
      </p>

      <Link
        href={`/produtos/${refToPath(product.ref)}`}
        className="group flex items-center gap-3 rounded-xl border border-line bg-surface p-2.5
                   transition-colors hover:border-line-strong focus-visible:outline-2
                   focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <div className="w-20 shrink-0 overflow-hidden rounded-lg border border-line">
          <ProductThumb
            name={product.name}
            productRef={product.ref}
            productType={product.productType}
          />
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <span
            className={[
              "w-fit rounded font-display text-[10px] font-bold tracking-wide uppercase",
              "px-1.5 py-0.5",
              viewingOriginal ? "bg-accent text-on-accent" : "bg-brand text-on-brand",
            ].join(" ")}
          >
            {viewingOriginal ? t("product.compatible") : t("product.original")}
          </span>

          <span className="line-clamp-2 text-[13px] leading-snug font-medium">{product.name}</span>

          <span className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="font-display text-[17px] font-extrabold tracking-tight tnum">
              <ProductPrice product={product} />
            </span>
            <span
              className={[
                "rounded px-1.5 py-0.5 font-display text-[11px] font-bold tnum",
                cheaper ? "bg-brand text-on-brand" : "bg-surface-2 text-ink-2",
              ].join(" ")}
            >
              {cheaper ? "−" : "+"}
              {percent}%
            </span>
          </span>

          <span className="text-[12px] text-ink-2">
            {body}
            {cheaper ? (
              <>
                {" "}
                <span className="font-semibold text-brand-ink tnum">
                  {t("related.youSave").replace("{v}", formatPrice(Math.abs(difference)))}
                </span>
              </>
            ) : null}
          </span>
        </div>

        <span className="shrink-0 self-center text-ink-3 group-hover:text-ink">
          <Icon name="arrow" className="size-5" strokeWidth={2} />
        </span>
      </Link>
      <CompareControl product={product} photo={imageFor(product.ref)} />
    </aside>
  );
}
