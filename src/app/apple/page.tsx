import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { ProductCard } from "@/components/ProductCard";
import { ApiUnavailableError, type Product } from "@/lib/api";
import { listPublishedProducts } from "@/lib/catalog";
import { departmentOf } from "@/lib/departments";
import { refToPath } from "@/lib/product";
import { t } from "@/lib/i18n";

export const metadata = { title: "Lançamentos Apple | ProComputers" };

const families = [
  { key: "iphone", label: "iPhone", departments: ["celulares"], model: /\biphone\b/i },
  { key: "mac", label: "Mac", departments: ["laptops", "computadores"], model: /\b(?:macbook|imac|mac\s+(?:mini|studio|pro))\b/i },
  { key: "audio", label: "Áudio", departments: ["audio"], model: /\b(?:airpods|homepod)\b/i },
  { key: "watch", label: "Watch", departments: ["smartwatches"], model: /\bapple\s*watch\b/i },
];

function familyOf(product: Product) {
  const department = departmentOf(product.productType).slug;
  const apple = product.brand?.trim().toUpperCase() === "APPLE";
  const name = product.name.trim();
  if (department === "outros") {
    // Some PHC device rows lack a type. An accessory that merely mentions an iPhone is a different article.
    const startsWithDevice = /^(?:Apple\s+)?(?:iPhone|MacBook|iMac|Mac|AirPods|HomePod|Apple\s*Watch)\b/i.test(name);
    return startsWithDevice ? families.find(family => family.model.test(name)) : undefined;
  }
  return families.find(family => family.departments.includes(department) && (apple || family.model.test(name)));
}

export default async function ApplePage({ searchParams }: { searchParams: Promise<{ familia?: string }> }) {
  const { familia } = await searchParams;
  const selected = families.find(f => f.key === familia);
  let stock: Product[] = [];
  let unavailable = false;
  try {
    stock = await listPublishedProducts({ inStock: true, sort: "name" });
  } catch (error) {
    if (!(error instanceof ApiUnavailableError)) throw error;
    unavailable = true;
  }
  const devices = stock.filter(p => p.inStock).flatMap(product => {
    const family = familyOf(product);
    return family ? [{ product, family }] : [];
  });
  const visible = selected ? devices.filter(d => d.family === selected) : devices;
  const featured = devices.find(({ product, family }) =>
    family.key === "iphone" && /\biphone\s*18\s*pro\b(?!\s*max)/i.test(product.name));
  const reserve = featured ? `/produtos/${refToPath(featured.product.ref)}`
    : "mailto:lojaonline@procomputers.co.mz?subject=Pedido%20de%20reserva%20do%20iPhone%2018%20Pro";

  return <div className="apple-showroom">
    <section className="apple-editorial" aria-labelledby="apple-title">
      <h1 id="apple-title"><Icon name="apple" className="apple-mark" />Lançamentos Apple</h1>
      <div className="apple-lead">
        <Image src="/campanhas/iphone-18-pro.webp" alt="iPhone 18 Pro. Pro further." width={1200} height={1200}
          sizes="(max-width: 700px) 100vw, 52vw" loading="eager" />
        <a className="apple-reserve" href={reserve} aria-label={featured ? "Reservar agora o iPhone 18 Pro" : "Pedir reserva do iPhone 18 Pro por e-mail"}>
          Reservar Agora <Icon name="arrow" className="size-4" />
        </a>
      </div>
      <div className="apple-features">
        <Link href="/apple?familia=audio#dispositivos">
          <Image src="/campanhas/airpods-5.webp" alt="AirPods 5 com cancelamento activo de ruído. Ver áudio Apple." width={1200} height={1200} sizes="(max-width: 700px) 48vw, 270px" />
        </Link>
        <Link href="/apple?familia=iphone#dispositivos">
          <Image src="/campanhas/iphone-18-pro-camera.webp" alt="Sistema de câmaras Pro. Ver iPhones." width={1200} height={1200} sizes="(max-width: 700px) 48vw, 270px" />
        </Link>
      </div>
    </section>
    <section id="dispositivos" className="apple-stock" aria-labelledby="stock-title">
      <h2 id="stock-title" className="font-display text-2xl font-extrabold tracking-tight">Dispositivos Apple em stock</h2>
      <nav aria-label="Filtrar dispositivos Apple" className="apple-filters">
        <Link href="/apple#dispositivos" aria-current={!selected ? "page" : undefined}>Todos</Link>
        {families.map(f => <Link key={f.key} href={`/apple?familia=${f.key}#dispositivos`}
          aria-current={selected === f ? "page" : undefined}>{f.label}</Link>)}
      </nav>
      {visible.length ? <ul className="bf-grid grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {visible.map(({ product }) => <li key={product.ref}><ProductCard product={product} /></li>)}
      </ul> : <p role="status">{unavailable ? t("error.apiBody") : "De momento não há dispositivos em stock nesta selecção."}</p>}
    </section>
  </div>;
}
