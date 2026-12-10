import type { Product } from "@/lib/api";
import { formatPrice } from "@/lib/product";
import { CHRISTMAS, NEW_YEAR } from "@/lib/holiday";

type PriceFields = Pick<Product, "price" | "originalPrice" | "discountPercent">;

export function ProductPrice({ product, detail = false, showBadge = true }: { product: PriceFields; detail?: boolean; showBadge?: boolean }) {
  const { price, originalPrice, discountPercent } = product;
  const onSale = originalPrice != null && originalPrice > price && (discountPercent ?? 0) > 0;
  const now = new Date().getTime();
  const campaign = now < CHRISTMAS ? " NATAL" : now < NEW_YEAR ? " ANO NOVO" : "";

  return <>
    {onSale && <span className="mb-1 flex flex-wrap items-center gap-2 text-xs font-medium">
      <del className="opacity-75">{formatPrice(originalPrice)}</del>
      {showBadge && <span className="bf-discount">−{discountPercent}%{detail && campaign}</span>}
      {detail && <span className="bf-saving">Poupas {formatPrice(originalPrice - price)}</span>}
    </span>}
    {formatPrice(price)}
  </>;
}
