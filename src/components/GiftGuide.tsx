import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { toParams, type CatalogFilters } from "@/lib/filters";

const guides: { title: string; description: string; photo: string; filters: Partial<CatalogFilters> }[] = [
  { title: "Até 5.000 MT", description: "Smartwatches, auriculares e cabos", photo: "/Produtos_Loja/PAURJBLTUNE110BLK1.jpg",
    filters: { maxPrice: 5000, types: ["SMART WATCH", "SMARTWATCH", "EARPHONE", "AUSCULTADORES", "CABO", "HDMI"] } },
  { title: "Até 20.000 MT", description: "AirPods e acessórios gaming", photo: "/carousel/pairpodapp3rd-cutout.png",
    filters: { maxPrice: 20000, types: ["AIRPODS", "HEADSET", "RATO", "TECLADO", "TECLADO + RATO"] } },
  { title: "Para Trabalhar em 2027", description: "Portáteis Dell, HP e Lenovo", photo: "/Produtos_Loja/PCPTDELLLAT5530TI51.jpg",
    filters: { dept: "laptops", brands: ["DELL", "HP", "LENOVO"] } },
  { title: "Casa & Energia", description: "UPS e colunas para a festa", photo: "/Produtos_Loja/PCOLJBLSTAGE3201.jpg",
    filters: { types: ["UPS", "COLUNAS"] } },
];

export function GiftGuide() {
  return <section aria-labelledby="gift-title">
    <h2 id="gift-title" className="mb-4 font-display text-2xl font-extrabold tracking-tight">Guia de Presentes por Orçamento</h2>
    <ul className="gift-guide">{guides.map(guide => <li key={guide.title}>
      <Link href={`/produtos?${toParams(guide.filters)}`}>
        <Image src={guide.photo} alt="" width={200} height={140} sizes="145px" />
        <span className="guide-arrow"><Icon name="arrow" className="size-4" /></span>
        <strong>{guide.title}</strong><small>{guide.description}</small>
      </Link>
    </li>)}</ul>
  </section>;
}
