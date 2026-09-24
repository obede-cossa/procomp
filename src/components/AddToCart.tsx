"use client";

import Link from "next/link";
import { useState } from "react";

import { useCarrinho } from "@/components/CarrinhoProvider";
import { Icon } from "@/components/Icon";
import { QTY_MAX } from "@/lib/carrinho";
import { t } from "@/lib/i18n";
import { formatPrice } from "@/lib/product";

/**
 * Replaces the per-product reservation form.
 *
 * The details — name, phone, email, NUIT — moved to the cart, because asking
 * for them four times to buy the four colours of one toner is the worst version
 * of this shop. Here there is only a quantity and a button.
 *
 * What goes into the cart is the reference and the quantity. The name and price
 * ride along purely so the cart drawer can render without a fetch; both are
 * re-read from the API on the cart page and again on the server when the
 * request is sent.
 */
export function AddToCart({
  productRef,
  name,
  price,
  brand,
}: {
  productRef: string;
  name: string;
  price: number;
  brand?: string | null;
}) {
  const { adicionar, itens, pronto } = useCarrinho();
  const [qty, setQty] = useState(1);
  const [feito, setFeito] = useState(false);

  const jaTem = itens.find((i) => i.ref.trim().toUpperCase() === productRef.trim().toUpperCase());

  return (
    <div className="flex max-w-sm flex-col gap-2">
      <div className="flex items-stretch gap-2">
        <div className="flex items-center gap-1 rounded-xl border border-line bg-surface-2 px-1">
          <button
            type="button"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            aria-label={t("carrinho.menos")}
            className="grid size-8 place-items-center rounded-lg text-ink-2 hover:bg-surface hover:text-ink"
          >
            −
          </button>
          <label htmlFor="add-qty" className="sr-only">
            {t("reserva.quantidade")}
          </label>
          <input
            id="add-qty"
            type="number"
            min={1}
            max={QTY_MAX}
            value={qty}
            onChange={(e) => setQty(Math.max(1, Math.min(QTY_MAX, Number(e.target.value) || 1)))}
            className="w-10 bg-transparent text-center text-sm tnum outline-none"
          />
          <button
            type="button"
            onClick={() => setQty((q) => Math.min(QTY_MAX, q + 1))}
            aria-label={t("carrinho.mais")}
            className="grid size-8 place-items-center rounded-lg text-ink-2 hover:bg-surface hover:text-ink"
          >
            +
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            adicionar({ ref: productRef, qty, nome: name, preco: price, marca: brand });
            setFeito(true);
            window.setTimeout(() => setFeito(false), 2200);
          }}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand py-3
                     font-display text-[15px] font-bold text-on-brand transition-opacity
                     hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2
                     focus-visible:outline-accent"
        >
          <Icon name="bag" className="size-[18px]" strokeWidth={2} />
          {t("carrinho.adicionar")}
        </button>
      </div>

      <p className="text-[12.5px] text-ink-2">
        {formatPrice(price * qty)} · {t("reserva.semCompromisso")}
      </p>

      {/* Confirmation in place, not a toast that flies past. `pronto` keeps the
          "already in the cart" line from appearing and then correcting itself
          on the first frame. */}
      {feito ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-brand-tint px-3 py-2 text-[13px] font-semibold text-brand-ink">
          <span>{t("carrinho.adicionado")}</span>
          <Link href="/carrinho" className="underline underline-offset-2">
            {t("carrinho.verCarrinho")}
          </Link>
        </div>
      ) : pronto && jaTem ? (
        <p className="text-[12.5px] text-ink-2">
          {t("carrinho.jaTem").replace("{n}", String(jaTem.qty))}
        </p>
      ) : null}
    </div>
  );
}
