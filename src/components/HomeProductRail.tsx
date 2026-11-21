import Link from "next/link";
import { ProductPrice } from "@/components/ProductPrice";
import { CompareControl } from "@/components/CompareProducts";
import { imageFor } from "@/lib/images";

import { ProductThumb } from "@/components/ProductThumb";
import type { Product } from "@/lib/api";
import { refToPath } from "@/lib/product";

function MiniProduct({ product, duplicate = false }: { product: Product; duplicate?: boolean }) {
  return (
    <div className="flex w-[13.5rem] shrink-0 flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-sm transition-all hover:-translate-y-1 hover:border-brand hover:shadow-lg sm:w-[15rem]">
      <Link
        href={`/produtos/${refToPath(product.ref)}`}
        tabIndex={duplicate ? -1 : undefined}
        className="group flex flex-1"
      >
        <div className="w-[42%] shrink-0 border-r border-line">
          <ProductThumb name={product.name} productRef={product.ref} productType={product.productType} />
        </div>
        <div className="flex min-w-0 flex-1 flex-col p-3">
          <span className="truncate text-[9px] font-bold tracking-[.08em] text-brand-ink uppercase">
            {product.brand || product.productType || "ProComputers"}
          </span>
          <h3 className="mt-1 line-clamp-3 text-[11.5px] leading-snug font-semibold">{product.name}</h3>
          <strong className="mt-auto pt-2 font-display text-[14px] font-extrabold tracking-tight tnum">
            <ProductPrice product={product} />
          </strong>
        </div>
      </Link>
      <div className="border-t border-line px-3 py-1.5">
        <CompareControl product={product} photo={imageFor(product.ref)} tabIndex={duplicate ? -1 : undefined} />
      </div>
    </div>
  );
}

export function HomeProductRail({ products }: { products: Product[] }) {
  if (products.length === 0) return null;

  return (
    <div className="product-rail group/rail overflow-hidden py-2" aria-label="Produtos em movimento">
      <div className="product-rail-track flex w-max gap-3 pr-3 group-hover/rail:[animation-play-state:paused] group-focus-within/rail:[animation-play-state:paused]">
        <div className="flex gap-3">
          {products.map((product) => <MiniProduct key={product.ref} product={product} />)}
        </div>
        <div className="flex gap-3" aria-hidden="true">
          {products.map((product) => <MiniProduct key={`copy-${product.ref}`} product={product} duplicate />)}
        </div>
      </div>
    </div>
  );
}
