import Link from "next/link";

import { AiBar } from "@/components/AiBar";
import { BlackFridayCountdown } from "@/components/BlackFridayCountdown";
import { Icon } from "@/components/Icon";
import type { Product } from "@/lib/api";
import { departmentOf } from "@/lib/departments";
import { compactName } from "@/lib/shop-specs";
import { imageFor } from "@/lib/images";
import { formatPrice, refToPath } from "@/lib/product";

export function BlackFridayBanner({ offers, products }: { offers: Product[]; products: Product[] }) {
  const pool = [...offers, ...products];
  const tiles: Product[] = [];
  for (const department of ["laptops", "smartwatches", "audio"]) {
    const pick = pool.find(p => departmentOf(p.productType).slug === department && imageFor(p.ref));
    if (pick) tiles.push(pick);
  }
  for (const p of pool) {
    if (tiles.length === 3) break;
    if (!tiles.some(tile => tile.ref === p.ref) && imageFor(p.ref)) tiles.push(p);
  }
  const maxDiscount = Math.max(0, ...offers.map(p => p.discountPercent ?? 0));

  return (
    <section id="black-friday" aria-labelledby="campaign-title" className="bf-hero">
      <div className="bf-hero-grid">
        <div className="bf-copy">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-widest text-[#b3bec7] uppercase">
            <span aria-hidden="true" className="h-px w-8 bg-lime-400" /> ProComputers · Novembro 2026
          </div>
          <h1 id="campaign-title" className="bf-title">Black<br /><em>Friday</em></h1>
          {maxDiscount > 0 && <p className="mt-4 text-lg text-white/85">Até <strong className="text-white">{maxDiscount}% de desconto</strong> em artigos seleccionados.</p>}
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <Link className="bf-cta" href={offers.length ? "#ofertas" : "/produtos"}>
              {offers.length ? "Ver ofertas" : "Explorar o catálogo"} <Icon name="arrow" className="size-4" />
            </Link>
            {offers.length > 0 && <BlackFridayCountdown />}
          </div>
        </div>
        <div className="hero-bento">
          {tiles.map((p, index) => <Link key={p.ref} href={`/produtos/${refToPath(p.ref)}`}>
            {(p.discountPercent ?? 0) > 0 && <span className="bento-tag">−{p.discountPercent}%</span>}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imageFor(p.ref)!} alt="" fetchPriority={index === 0 ? "high" : "auto"} />
            <span className="bento-caption"><small>{compactName(p)}</small><strong>{formatPrice(p.price)}</strong></span>
          </Link>)}
        </div>
      </div>
      <div className="bf-hero-foot">
        <div className="bf-perks"><span><Icon name="box" />Stock real</span><span><Icon name="store" />Reserva online</span>
          <Link href="/entregas"><Icon name="arrow" />Entregas em todo o país</Link></div>
        <AiBar />
      </div>
    </section>
  );
}
