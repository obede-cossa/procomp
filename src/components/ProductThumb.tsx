import { Icon, iconForType } from "@/components/Icon";
import { imageFor } from "@/lib/images";
import { t } from "@/lib/i18n";
import { placeholderLabel } from "@/lib/product";

/**
 * A product's picture, or the tile that stands in for one.
 *
 * Of the 134 articles the shop publishes today, most are photographed; of the
 * 5,733 behind them, almost none are. So the placeholder is not a temporary
 * state — it is what the catalogue looks like the moment anyone browses past
 * the published range, and it has to look chosen rather than failed.
 *
 * The tile is a tinted disc, the glyph for the product's type, and the model
 * code (259A, CE285) underneath — because the code is what is printed on the
 * box the customer is holding, and it is what they search for.
 */
export function ProductThumb({
  name,
  productRef,
  productType,
  size = "card",
}: {
  name: string;
  productRef: string;
  productType?: string | null;
  size?: "card" | "detail";
}) {
  const shape = size === "card" ? "aspect-square w-full" : "aspect-square w-full max-w-72";
  const src = imageFor(productRef);

  if (src) {
    return (
      <div className={`relative overflow-hidden bg-white ${shape}`}>
        {/*
          Plain <img>, not next/image. These are static files already sitting in
          `public/`, served by the same origin, and every one is a product shot
          on white — there is no layout shift to prevent and no remote host to
          proxy. next/image would add an optimisation round trip for nothing.

          `object-contain` on white, never `cover`: cropping a cartridge box so
          it fills the tile cuts off the model number, which is the one thing
          the customer is looking for.
        */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={name}
          loading="lazy"
          decoding="async"
          className="absolute inset-0 size-full object-contain p-3"
        />
      </div>
    );
  }

  const label = placeholderLabel(name, productRef);

  return (
    <div
      aria-label={t("product.noImage")}
      role="img"
      className={`branded-placeholder relative grid place-items-center ${shape}`}
    >
      <span
        aria-hidden
        className="absolute aspect-square w-[58%] rounded-full bg-brand/12"
      />
      <span className="relative flex flex-col items-center gap-1.5 text-lime-300">
        <Icon
          name={iconForType(productType)}
          className={size === "card" ? "size-8" : "size-14"}
          strokeWidth={1.5}
        />
        <span
          className={[
            "font-mono font-semibold tracking-tight opacity-70 select-none",
            size === "card" ? "text-[11px]" : "text-sm",
          ].join(" ")}
        >
          {label}
        </span>
      </span>
    </div>
  );
}
