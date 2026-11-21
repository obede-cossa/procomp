"use client";

import Link from "next/link";
import { useState } from "react";
import { useCarrinho } from "@/components/CarrinhoProvider";
import type { Product } from "@/lib/api";
import { packRole, packSaving, PACK_PERCENT } from "@/lib/setup";
import { formatPrice, refToPath } from "@/lib/product";

export function SetupPack({ products }: { products: (Product & { photo?: string })[] }) {
  const { adicionarPack, pronto } = useCarrinho();
  const [result, setResult] = useState<"added" | "limit" | null>(null);
  const subtotal = products.reduce((sum, p) => sum + p.price, 0);
  const saving = packSaving(products.map(p => ({ role: packRole(p), price: p.price, qty: 1 })));
  return <section className="setup-pack">
    <h2>Compre junto e poupe</h2>
    <ul>{products.map(p => <li key={p.ref}><Link href={`/produtos/${refToPath(p.ref)}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {p.photo && <img src={p.photo} alt="" />}<span>{p.name}</span><b>{formatPrice(p.price)}</b>
    </Link></li>)}</ul>
    <footer><div><del>{formatPrice(subtotal)}</del><strong>{formatPrice(subtotal - saving)}</strong>
      <span>Poupas mais {formatPrice(saving)} no pack</span></div>
      <button type="button" disabled={!pronto} onClick={() => setResult(adicionarPack(products.map(p => ({
        ref: p.ref, qty: 1, nome: p.name, preco: p.price, marca: p.brand }))) ? "added" : "limit")}>
        Reservar pack (−{PACK_PERCENT}% extra)</button>
    </footer>
    {result && <p role="status">{result === "added" ? "Pack adicionado. " : "O pack excede o limite do carrinho. "}<Link href="/carrinho">Ver carrinho →</Link></p>}
  </section>;
}
