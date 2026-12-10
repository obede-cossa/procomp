"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Product } from "@/lib/api";
import { CHRISTMAS, NEW_YEAR } from "@/lib/holiday";
import { formatPrice, refToPath } from "@/lib/product";

interface LiveLine { ref: string; existe: boolean; emStock?: boolean; publicado?: boolean; desconto?: number; preco?: number; stockLabel?: string; pickupUnits?: number | null; campaignPickupLevel?: number | null }

function FlashStock({ line }: { line?: LiveLine }) {
  const units = line?.pickupUnits ?? line?.campaignPickupLevel;
  if (units == null || units < 1) return <small>{line?.stockLabel ?? "A confirmar stock por filial"}</small>;
  const label = units === 1 ? "Resta 1 unidade" : units < 5 ? `Restam ${units} unidades` : "5 ou mais unidades";
  const now = new Date().getTime();
  const urgency = units < 5 && now < NEW_YEAR ? (now < CHRISTMAS ? "Últimas unidades para o Natal! " : "Últimas unidades para o fim de ano! ") : "";
  return <><small>{urgency}{label} para levantamento</small>
    <meter aria-label="Stock para levantamento, escala até 5 unidades" min={0} max={5} value={Math.min(5, units)} /></>;
}

export function FlashDeals({ products }: { products: Product[] }) {
  const [live, setLive] = useState<LiveLine[] | null>(null);
  const refs = JSON.stringify(products.map(p => p.ref));
  useEffect(() => {
    const controller = new AbortController();
    let timer: number;
    async function refresh() {
      try {
        const response = await fetch("/api/carrinho", { method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refs: JSON.parse(refs) }), cache: "no-store", signal: controller.signal });
        if (!response.ok) throw Error();
        const data = await response.json();
        if (!controller.signal.aborted) setLive(data.linhas);
      } catch { if (!controller.signal.aborted) setLive(null); }
      if (!controller.signal.aborted) timer = window.setTimeout(refresh, 45000);
    }
    void refresh();
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [refs]);
  const deals = products.flatMap(p => {
    const fresh = live?.find(l => l.ref === p.ref);
    if (fresh && (!fresh.existe || !fresh.emStock || !fresh.publicado || !fresh.desconto)) return [];
    return [{ p, fresh }];
  });
  if (!deals.length) return null;
  return <section className="flash-strip"><header><h2>Ofertas relâmpago</h2><span>Levantamento em Maputo ou Pemba · Stock por filial a cada 45 s</span></header>
    <ul>{deals.map(({ p, fresh }) => <li key={p.ref}><Link href={`/produtos/${refToPath(p.ref)}`}>
      <span className="flash-price">{formatPrice(fresh?.preco ?? p.price)} <b>−{fresh?.desconto ?? p.discountPercent}%</b></span>
      <strong>{p.name}</strong>
      <FlashStock line={fresh} />
    </Link></li>)}</ul>
  </section>;
}
