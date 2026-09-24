/*
  How many products actually have a photograph?

  Reads public/Produtos_Loja and asks the catalogue API for every product, then
  reports coverage — overall, among products in stock, and by product type.
  That last breakdown is the one that decides whether images ship: covering
  every in-stock TONER is worth doing, covering 30% of everything is not,
  because a half-covered grid reads as broken while a fully-covered category
  beside a fully-placeholder one reads as a choice.

  Usage, with the API running:
      node tools/image-coverage.mjs
      node tools/image-coverage.mjs http://localhost:5000
*/

import { readdirSync } from "node:fs";
import { join } from "node:path";

const API = process.argv[2] ?? process.env.PHC_API_BASE_URL ?? "http://localhost:5000";
const FOLDER = join(process.cwd(), "public", "Produtos_Loja");
const MAX_IMAGES = 10;

let files;
try {
  files = readdirSync(FOLDER);
} catch {
  console.error(`Não encontrei a pasta ${FOLDER}`);
  process.exit(1);
}

const have = new Set(
  files
    .filter((f) => f.lastIndexOf(".") > 0)
    .map((f) => f.slice(0, f.lastIndexOf(".")).toUpperCase()),
);

/* Forward resolution only — see src/lib/images.ts for why parsing a filename
   back into a reference cannot be done safely. */
const countFor = (ref) => {
  let n = 0;
  for (let i = 1; i <= MAX_IMAGES; i += 1) if (have.has(`${ref.toUpperCase()}${i}`)) n += 1;
  return n;
};

const products = [];
for (let page = 1; ; page += 1) {
  const url = `${API}/catalog/products?inStock=false&pageSize=200&page=${page}`;
  const res = await fetch(url);
  if (!res.ok) {
    console.error(`${url} devolveu ${res.status}`);
    process.exit(1);
  }
  const body = await res.json();
  products.push(...body.items);
  if (!body.hasMore) break;
}

const withImage = products.filter((p) => countFor(p.ref) > 0);
const inStock = products.filter((p) => p.inStock);
const inStockWith = inStock.filter((p) => countFor(p.ref) > 0);
const matchedFiles = products.reduce((sum, p) => sum + countFor(p.ref), 0);

const pct = (a, b) => (b === 0 ? "—" : `${((100 * a) / b).toFixed(1)}%`);

console.log(`ficheiros na pasta      ${have.size}`);
console.log(`ficheiros atribuídos    ${matchedFiles}`);
/* A gap here means files whose name matches no live product reference —
   discontinued articles, typos, or images for a company we do not sell. */
console.log(`ficheiros órfãos        ${have.size - matchedFiles}`);
console.log("");
console.log(`catálogo com imagem     ${withImage.length} / ${products.length}  ${pct(withImage.length, products.length)}`);
console.log(`com stock e com imagem  ${inStockWith.length} / ${inStock.length}  ${pct(inStockWith.length, inStock.length)}`);
console.log("");
console.log("por tipo de produto (só artigos com stock, ordenado por cobertura):");

const byType = new Map();
for (const p of inStock) {
  const key = p.productType ?? "(sem tipo)";
  const row = byType.get(key) ?? { total: 0, withImage: 0 };
  row.total += 1;
  if (countFor(p.ref) > 0) row.withImage += 1;
  byType.set(key, row);
}

[...byType.entries()]
  .filter(([, r]) => r.total >= 3)
  .sort((a, b) => b[1].withImage / b[1].total - a[1].withImage / a[1].total || b[1].total - a[1].total)
  .slice(0, 25)
  .forEach(([type, r]) =>
    console.log(`  ${type.padEnd(18)} ${String(r.withImage).padStart(4)} / ${String(r.total).padStart(4)}  ${pct(r.withImage, r.total)}`),
  );
