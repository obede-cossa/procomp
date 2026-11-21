"use client";

import Link from "next/link";
import { useCarrinho } from "@/components/CarrinhoProvider";
import { Icon } from "@/components/Icon";
import type { Product } from "@/lib/api";

export function QuickReserve({ product }: { product: Pick<Product, "ref" | "name" | "price" | "brand"> }) {
  const { adicionar, itens, pronto } = useCarrinho();
  const inCart = pronto && itens.some(item => item.ref === product.ref);
  return inCart ? (
    <Link href="/carrinho" className="bf-quick" aria-label={`Ver ${product.name} no carrinho`}>
      <Icon name="bag" className="size-4" />Ver carrinho
    </Link>
  ) : (
    <button type="button" className="bf-quick" disabled={!pronto}
      aria-label={`Reserva rápida de ${product.name}`}
      onClick={() => adicionar({ ref: product.ref, qty: 1, nome: product.name, preco: product.price, marca: product.brand })}>
      <Icon name="bag" className="size-4" />Reserva rápida
    </button>
  );
}
