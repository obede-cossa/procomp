"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";

import {
  adicionar as adicionarItem,
  alterarQty as alterarQtyItem,
  contar,
  CHAVE, ITENS_MAX, QTY_MAX,
  ler,
  gravar,
  remover as removerItem,
  totalIndicativo,
  type ItemCarrinho,
} from "@/lib/carrinho";

/**
 * One provider around the whole app, so the header badge and the product page
 * see the same cart without prop-drilling through server components.
 *
 * Two details that are easy to get wrong:
 *
 * Hydration. The first client render has to match the HTML the server sent,
 * and the server knows nothing about localStorage. So the state starts empty
 * and is loaded in an effect; `pronto` lets consumers hold their space for one
 * frame instead of flashing "0" and then the real number.
 *
 * Other tabs. Someone adds a toner in one tab and the other tab's badge is
 * stale until it reloads. The `storage` event fires only in the *other* tabs,
 * which is exactly what is needed here.
 */

interface Contexto {
  itens: ItemCarrinho[];
  total: number;
  quantidade: number;
  pronto: boolean;
  adicionar: (item: ItemCarrinho) => void;
  adicionarPack: (items: ItemCarrinho[]) => boolean;
  alterarQty: (ref: string, qty: number) => void;
  remover: (ref: string) => void;
  limpar: () => void;
}

const CarrinhoContext = createContext<Contexto | null>(null);

export function CarrinhoProvider({ children }: { children: React.ReactNode }) {
  const [itens, setItens] = useState<ItemCarrinho[]>([]);
  const [pronto, setPronto] = useState(false);

  useEffect(() => {
    // The server cannot read browser storage. Restore the persisted snapshot after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setItens(ler());
    setPronto(true);

    const aoMudar = (evento: StorageEvent) => {
      if (evento.key === CHAVE || evento.key === null) setItens(ler());
    };
    window.addEventListener("storage", aoMudar);
    return () => window.removeEventListener("storage", aoMudar);
  }, []);

  /* Every mutation writes through to localStorage immediately. There is no
     "save" step and nothing to lose if the tab closes mid-thought. */
  const aplicar = useCallback((proximo: ItemCarrinho[]) => {
    setItens(proximo);
    gravar(proximo);
  }, []);

  const valor: Contexto = {
    itens,
    total: totalIndicativo(itens),
    quantidade: contar(itens),
    pronto,
    adicionar: (item) => aplicar(adicionarItem(itens, item)),
    adicionarPack: (items) => {
      let next = itens;
      for (const item of items) {
        const existing = next.find(line => line.ref.toUpperCase() === item.ref.toUpperCase());
        if ((!existing && next.length >= ITENS_MAX) || (existing?.qty ?? 0) + item.qty > QTY_MAX) return false;
        next = adicionarItem(next, item);
      }
      aplicar(next);
      return true;
    },
    alterarQty: (ref, qty) => aplicar(alterarQtyItem(itens, ref, qty)),
    remover: (ref) => aplicar(removerItem(itens, ref)),
    limpar: () => aplicar([]),
  };

  return <CarrinhoContext.Provider value={valor}>{children}</CarrinhoContext.Provider>;
}

export function useCarrinho(): Contexto {
  const ctx = useContext(CarrinhoContext);
  if (!ctx) {
    throw new Error("useCarrinho fora do CarrinhoProvider — falta envolver o layout.");
  }
  return ctx;
}
