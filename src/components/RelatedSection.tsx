import Link from "next/link";

import { ProductCard } from "@/components/ProductCard";
import type { Product } from "@/lib/api";

/**
 * A titled row of products under the detail page.
 *
 * Reuses ProductCard rather than introducing a second, smaller card. A compact
 * variant would drop the price badge and the original/compatible tag, which are
 * the two things that make the row worth scrolling past in the first place.
 */
export function RelatedSection({
  title,
  subtitle,
  products,
  seeAllHref,
  seeAllLabel,
}: {
  title: string;
  subtitle?: string;
  products: Product[];
  seeAllHref?: string;
  seeAllLabel?: string;
}) {
  if (products.length === 0) return null;

  return (
    <section>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <div>
          <h2 className="font-display text-lg font-bold tracking-tight">{title}</h2>
          {subtitle ? <p className="mt-0.5 text-[13px] text-ink-2">{subtitle}</p> : null}
        </div>
        {seeAllHref && seeAllLabel ? (
          <Link href={seeAllHref} className="text-[13.5px] font-semibold text-brand-ink">
            {seeAllLabel}
          </Link>
        ) : null}
      </div>

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
        {products.map((product) => (
          <li key={product.ref} className="contents">
            <ProductCard product={product} />
          </li>
        ))}
      </ul>
    </section>
  );
}
