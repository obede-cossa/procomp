"use client";

import { useState } from "react";
import { DeliveryMap } from "@/components/DeliveryMap";
import { cotarEntrega, PROVINCIAS, type ProvinciaId } from "@/lib/delivery";

export function DeliveryEstimator() {
  const [provincia, setProvincia] = useState<ProvinciaId>("gaza");
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="rounded-2xl border border-line bg-surface p-5">
        <label htmlFor="coverage-provincia" className="text-sm font-semibold">Escolha a sua província</label>
        <select id="coverage-provincia" value={provincia} onChange={(e) => setProvincia(e.target.value as ProvinciaId)} className="mt-2 w-full rounded-lg border border-line bg-surface-2 p-3 text-ink">
          {PROVINCIAS.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
        </select>
        <DeliveryMap value={provincia} />
      </div>
      <div className="rounded-2xl border border-line bg-surface p-5">
        <h2 className="font-display text-lg font-bold">Taxas de entrega</h2>
        <table className="mt-4 w-full text-left text-sm">
          <caption className="sr-only">Taxas por província e origem de expedição</caption>
          <thead><tr className="border-b border-line text-ink-2"><th className="py-2">Província</th><th>Origem</th><th className="text-right">MZN</th></tr></thead>
          <tbody>{PROVINCIAS.map((p) => {
            const cotacao = cotarEntrega(p.id)!;
            return <tr key={p.id} className={provincia === p.id ? "bg-brand-tint" : "border-b border-line"}><th scope="row" className="py-2 font-medium">{p.nome}</th><td>{cotacao.origem}</td><td className="text-right tnum">{cotacao.taxa === 0 ? "Grátis" : cotacao.taxa.toLocaleString("pt-MZ")}</td></tr>;
          })}</tbody>
        </table>
      </div>
    </div>
  );
}
