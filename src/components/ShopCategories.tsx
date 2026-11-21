import Link from "next/link";
import type { Product } from "@/lib/api";
import { DEPARTMENTS, departmentOf } from "@/lib/departments";
import { imageFor } from "@/lib/images";

const display = ["laptops", "celulares", "audio", "smartwatches", "energia", "impressoras"];

export function ShopCategories({ products }: { products: Product[] }) {
  const categories = display.flatMap(slug => {
    const department = DEPARTMENTS.find(d => d.slug === slug)!;
    const members = products.filter(p => departmentOf(p.productType) === department);
    const photo = members.map(p => imageFor(p.ref)).find(Boolean);
    return photo ? [{ department, photo, count: members.length }] : [];
  });
  if (!categories.length) return null;
  return <section><h2 className="mb-4 font-display text-2xl font-extrabold">Comprar por categoria</h2>
    <ul className="visual-categories">{categories.map(({ department, photo, count }) => <li key={department.slug}>
      <Link href={`/produtos?dept=${department.slug}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo} alt="" loading="lazy" /><strong>{department.name}</strong><small>{count} em stock</small>
      </Link>
    </li>)}</ul></section>;
}
