import Link from "next/link";

import { CompareControl } from "@/components/CompareProducts";
import { laptopSpecs } from "@/lib/shop-specs";
import { isBestSeller, shipsFree } from "@/lib/merchandising";
import { imageFor } from "@/lib/images";
import { ProductPrice } from "@/components/ProductPrice";
import { ProductThumb } from "@/components/ProductThumb";
import { QuickReserve } from "@/components/QuickReserve";
import type { Product } from "@/lib/api";
import { t } from "@/lib/i18n";
import { refToPath } from "@/lib/product";

export function ProductCard({ product }: { product: Product }) {
  const href = `/produtos/${refToPath(product.ref)}`;
  const specs = laptopSpecs(product);
  const chips = [specs.processor, specs.ram && specs.ram + "GB RAM", specs.diskLabel].filter(Boolean);
  return <article className="bf-card">
    <div className="relative overflow-hidden border-b border-line">
      <ProductThumb name={product.name} productRef={product.ref} productType={product.productType} />
      <div className="absolute left-2 top-2 flex flex-wrap gap-1.5">
        {(product.discountPercent ?? 0) > 0 && <span className="bf-discount">−{product.discountPercent}% BLACK FRIDAY</span>}
        {isBestSeller(product.ref) && <span className="sales-tag">TOP VENDAS</span>}
        {shipsFree(product.ref) && <span className="shipping-tag" title="Envio grátis em todo o país quando todos os artigos da reserva têm este selo">ENVIO GRÁTIS</span>}
        {product.isOriginal != null && <span className="rounded bg-surface px-2 py-1 text-xs font-semibold">{t(product.isOriginal ? "product.original" : "product.compatible")}</span>}
        {!product.inStock && <span className="rounded bg-ink px-2 py-1 text-xs text-page">{t("product.outOfStock")}</span>}
      </div>
    </div>
    <div className="flex flex-1 flex-col gap-2 p-3 sm:p-4">
      <span className="text-[10px] font-bold tracking-widest text-ink-2 uppercase">{product.brand || product.productType}</span>
      <h3 className="line-clamp-3 text-sm leading-snug font-semibold">
        <Link className="bf-card-link" href={href}>{product.name}</Link>
      </h3>
      {chips.length > 0 && <div className="spec-chips">{chips.map(chip => <span key={chip}>{chip}</span>)}</div>}
      <span className="text-xs text-ink-2">{product.inStock ? "Em stock" : t("product.onRequest")}</span>
      <p className="mt-auto pt-2 font-display text-base font-extrabold tracking-tight tnum">
        <ProductPrice product={product} showBadge={false} />
        {product.unit && <small className="ml-1 font-normal text-ink-2">/ {product.unit}</small>}
      </p>
      <span className="hidden truncate font-mono text-[10px] text-ink-2 sm:block">{product.ref}</span>
      <CompareControl product={product} photo={imageFor(product.ref) || undefined} />
      {product.inStock && <QuickReserve product={product} />}
    </div>
  </article>;
}
