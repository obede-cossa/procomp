"use client";

import { createContext, useContext, useRef, useState } from "react";
import type { Product } from "@/lib/api";
import { formatPrice } from "@/lib/product";
import { compactName, laptopSpecs } from "@/lib/shop-specs";

type Entry = { product: Product; photo?: string };
const Compare = createContext<{ entries: Entry[]; toggle(entry: Entry): void } | null>(null);
// Published PassMark samples, October–November 2026. Match exact CPU models only.
const cpuMarks: Record<string, number> = { "Core i5-1245U": 12721, "Core i7-1165G7": 9722, "Core i7-1355U": 13840 };

export function CompareControl({ product, photo, tabIndex }: Entry & { tabIndex?: number }) {
  const ctx = useContext(Compare);
  if (!ctx) return null;
  const selected = ctx.entries.some(e => e.product.ref === product.ref);
  return <label className="compare-control"><input type="checkbox" tabIndex={tabIndex} checked={selected}
    disabled={!selected && ctx.entries.length === 3} onChange={() => ctx.toggle({ product, photo })} />
    Comparar<span className="sr-only"> {product.name}</span></label>;
}

export function CompareProvider({ children }: { children: React.ReactNode }) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const dialog = useRef<HTMLDialogElement>(null);
  function toggle(entry: Entry) {
    setEntries(current => current.some(e => e.product.ref === entry.product.ref)
      ? current.filter(e => e.product.ref !== entry.product.ref)
      : current.length < 3 ? [...current, entry] : current);
  }
  const specs = entries.map(e => laptopSpecs(e.product));
  function row(label: string, values: (string | number | null)[], scores?: (number | null)[]) {
    const known = scores?.filter((n): n is number => n != null) ?? [];
    const best = known.length === entries.length && new Set(known).size > 1 ? Math.max(...known) : null;
    return <tr><th scope="row">{label}</th>{values.map((value, i) => {
      const wins = best != null && best === scores?.[i];
      return <td key={entries[i].product.ref} className={wins ? "spec-winner" : undefined}>
        {value ?? "—"}{wins && <span className="sr-only"> · melhor valor</span>}</td>;
    })}</tr>;
  }
  const marks = specs.map(s => cpuMarks[s.processor ?? ""] ?? null);
  return <Compare.Provider value={{ entries, toggle }}>{children}
    {entries.length > 0 && <aside className="compare-dock" aria-label="Produtos a comparar">
      <span aria-live="polite">{entries.length}/3</span>
      <button type="button" disabled={entries.length < 2} onClick={() => dialog.current?.showModal()}>Comparar ({entries.length})</button>
      <button type="button" onClick={() => setEntries([])}>Limpar</button>
    </aside>}
    <dialog ref={dialog} className="compare-dialog" aria-labelledby="compare-title">
      <header><h2 id="compare-title">Comparar produtos</h2><button type="button" onClick={() => dialog.current?.close()}>Fechar ×</button></header>
      <div className="overflow-x-auto"><table><thead><tr><th scope="col">Artigo</th>
        {entries.map(({product, photo}) => <th scope="col" key={product.ref}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {photo && <img alt="" src={photo} />} {compactName(product)}
        </th>)}</tr></thead><tbody>
          {row("Preço", entries.map(e => formatPrice(e.product.price)), entries.map(e => -e.product.price))}
          {row("Marca", entries.map(e => e.product.brand || null))}
          {specs.some(s => s.processor) && row("Processador", specs.map(s => s.processor))}
          {marks.some(n => n != null) && row("CPU Mark", marks, marks)}
          {specs.some(s => s.ram) && row("Memória RAM", specs.map(s => s.ram ? s.ram + " GB" : null), specs.map(s => s.ram))}
          {specs.some(s => s.diskGB) && row("Armazenamento", specs.map(s => s.diskLabel), specs.map(s => s.diskGB))}
          {row("Desconto", entries.map(e => (e.product.discountPercent ?? 0) + "%"), entries.map(e => e.product.discountPercent ?? 0))}
          {row("Disponibilidade", entries.map(e => e.product.inStock ? "Em stock" : "Sob consulta"))}
        </tbody></table></div>
      {marks.some(n => n != null) && <a className="text-xs underline" href="https://www.cpubenchmark.net/compare/4733vs3814vs5317">Fonte dos valores CPU Mark · PassMark, Out.–Nov. 2026</a>}
    </dialog>
  </Compare.Provider>;
}
