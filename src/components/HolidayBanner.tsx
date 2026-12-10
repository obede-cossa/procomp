import Link from "next/link";
import Image from "next/image";

import { AiBar } from "@/components/AiBar";
import { HolidayCountdown } from "@/components/HolidayCountdown";
import { Icon } from "@/components/Icon";
import type { Product } from "@/lib/api";
import { departmentOf } from "@/lib/departments";
import { imageFor } from "@/lib/images";
import { formatPrice, refToPath } from "@/lib/product";
import { compactName } from "@/lib/shop-specs";

const showcase = [
  { dept: "laptops", label: "Portáteis", photo: "/Produtos_Loja/PCPTDELLLAT5530TI51.jpg" },
  { dept: "smartwatches", label: "Smartwatches", photo: "/carousel/psmartwatchappl8m-cutout.png" },
  { dept: "audio", label: "Áudio", photo: "/carousel/pairpodapp3rd-cutout.png" },
];

export function HolidayBanner({ offers, products }: { offers: Product[]; products: Product[] }) {
  const pool = [...offers, ...products];
  const maxDiscount = Math.max(0, ...offers.map(p => p.discountPercent ?? 0));
  return (
    <section id="natal-ano-novo" aria-labelledby="campaign-title" className="bf-hero">
      <div className="bf-hero-grid">
        <div className="bf-copy">
          <span className="campaign-pill"><Icon name="spark" className="size-4" /> Especial Natal &amp; Ano Novo 2026</span>
          <h1 id="campaign-title" className="bf-title">O Presente Perfeito.<br /><em>O Melhor Começo de Ano.</em></h1>
          {maxDiscount > 0 && <p className="mt-4 text-white/90">Até <strong>{maxDiscount}% de desconto</strong> em artigos seleccionados.</p>}
          <div className="mt-6 flex flex-wrap items-center gap-5">
            <Link className="bf-cta" href={offers.length ? "#ofertas" : "/produtos"}>
              {offers.length ? "Ver ofertas" : "Explorar o catálogo"} <Icon name="arrow" className="size-4" />
            </Link>
            <HolidayCountdown />
          </div>
        </div>
        <div className="hero-bento">
          {showcase.map(({ dept, label, photo }, index) => {
            const product = pool.find(p => departmentOf(p.productType).slug === dept && imageFor(p.ref));
            return <Link key={dept} href={product ? `/produtos/${refToPath(product.ref)}` : `/produtos?dept=${dept}`}>
              <div className="showcase-tags">
                {index === 0 && <span className="gift-ribbon"><Icon name="gift" className="size-3.5" /> Top Presente de Natal</span>}
                {product && offers.includes(product) && <span className="bento-tag">−{product.discountPercent}%</span>}
              </div>
              <Image src={product ? imageFor(product.ref)! : photo} alt="" fill
                sizes={index === 0 ? "(max-width: 640px) 55vw, 280px" : "(max-width: 640px) 36vw, 200px"}
                loading={index === 0 ? "eager" : "lazy"} />
              <span className="bento-caption">
                <small>{product ? compactName(product) : label}</small>
                <strong>{product ? formatPrice(product.price) : "Ver selecção"} <Icon name="arrow" className="size-3.5" /></strong>
              </span>
            </Link>;
          })}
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
