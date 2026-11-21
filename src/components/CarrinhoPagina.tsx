"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { useCarrinho } from "@/components/CarrinhoProvider";
import { Icon } from "@/components/Icon";
import { DeliveryMap } from "@/components/DeliveryMap";
import { cotarEntrega, PROVINCIAS, type ProvinciaId } from "@/lib/delivery";
import { packSaving, type PackRole } from "@/lib/setup";
import { QTY_MAX } from "@/lib/carrinho";
import { t, type Key } from "@/lib/i18n";
import { formatPrice, refToPath } from "@/lib/product";
/* reserva-tipos, never reserva: that one imports node:fs/promises to append the
   log, and pulling it across the client boundary makes Turbopack panic rather
   than report a module error. */
import { ITENS_MAX as PEDIDO_ITENS_MAX, type ReservaErro } from "@/lib/reserva-tipos";

/**
 * The cart, and the request form with it.
 *
 * Client-side because the cart lives in localStorage and no server component
 * can see it. On mount it posts the references to /api/carrinho and renders
 * what comes back — the price on screen is the price the shop has right now,
 * not the one that was cached when the item was added. Where the two differ,
 * the difference is shown rather than silently corrected.
 *
 * Nothing here is a checkout. No payment, no stock held. The button says
 * "pedir reserva" and the confirmation says "recebido", because at that moment
 * a person still has to look at it.
 */

interface Linha {
  ref: string;
  existe: boolean;
  nome?: string;
  preco?: number;
  marca?: string | null;
  tipo?: string | null;
  original?: boolean | null;
  unidade?: string | null;
  emStock?: boolean;
  noBalcao?: boolean;
  role?: PackRole | null;
  shipsFree?: boolean;
}

/** Everything the server can answer with, plus the ways the fetch itself fails. */
type Falha = ReservaErro | "envio" | "configuracao" | "formato";

type Envio =
  | { fase: "parado" }
  | { fase: "enviar" }
  | { fase: "feito"; id: string; precisaTransferencia: boolean }
  | { fase: "erro"; erro: Falha };

/*
  `Record<Falha, Key>` and not `Record<string, string>`: the value side has to be
  a real translation key or `t()` will not take it, and the key side has to be
  total, so adding an error code to `Falha` fails the build here instead of
  rendering an empty red box. That is how the missing `bot` entry showed up.
*/
const MENSAGENS: Record<Falha, Key> = {
  entrega: "reserva.erroEntrega",
  ref: "reserva.erroRef",
  qty: "reserva.erroQty",
  nome: "reserva.erroNome",
  telefone: "reserva.erroTelefone",
  email: "reserva.erroEmail",
  nuit: "reserva.erroNuit",
  limite: "reserva.erroLimite",
  indisponivel: "carrinho.erroIndisponivel",
  envio: "reserva.erroEnvio",
  configuracao: "reserva.erroEnvio",
  formato: "reserva.erroEnvio",
  /* Unreachable: the honeypot is answered with a fake success, so "bot" never
     comes back over the wire. Present because the type demands it, and a
     generic message is the right thing if that ever changes. */
  bot: "reserva.erroEnvio",
};

/**
 * Turns whatever arrived in the response body into a code we have a message for.
 *
 * `corpo.erro` comes off `JSON.parse`, so it is `any` — an unexpected string
 * would index the map to `undefined` and render a blank warning box. Anything
 * unrecognised becomes "envio", which reads "could not send, call us".
 */
function falhaDe(codigo: unknown): Falha {
  return typeof codigo === "string" && codigo in MENSAGENS ? (codigo as Falha) : "envio";
}

export function CarrinhoPagina() {
  const { itens, alterarQty, remover, limpar, pronto } = useCarrinho();
  const [linhas, setLinhas] = useState<Linha[] | null>(null);
  const [envio, setEnvio] = useState<Envio>({ fase: "parado" });
  const [delivery, setDelivery] = useState(false);
  const [provincia, setProvincia] = useState<ProvinciaId>("maputo-cidade");


  /* Re-validate whenever the set of references changes. Quantity changes do not
     need a round trip — the price per unit is the same. */
  const chave = itens.map((i) => i.ref).join("|");

  useEffect(() => {
    if (!pronto) return;
    if (itens.length === 0) {
      return;
    }
    let vivo = true;
    (async () => {
      try {
        const resposta = await fetch("/api/carrinho", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refs: itens.map((i) => i.ref) }),
        });
        const corpo = await resposta.json();
        if (vivo) setLinhas(Array.isArray(corpo.linhas) ? corpo.linhas : []);
      } catch {
        // The snapshot is all we have. Shown with a warning below.
        if (vivo) setLinhas(null);
      }
    })();
    return () => {
      vivo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave, pronto]);

  if (envio.fase === "feito") {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-brand-line bg-brand-tint p-6 text-center">
        <p className="flex items-center justify-center gap-2 font-display text-lg font-bold text-brand-ink">
          <Icon name="clock" className="size-5" strokeWidth={2} />
          {t("reserva.recebido")}
        </p>
        <p className="mt-2 text-[14px] text-ink-2">
          {t("reserva.recebidoCorpo")}{" "}
          <strong className="font-mono text-ink">{envio.id}</strong>
        </p>
        {envio.precisaTransferencia ? (
          <p className="mt-2.5 text-[13px] text-ink-2">{t("carrinho.algumTransferencia")}</p>
        ) : null}
        <Link
          href="/produtos"
          className="mt-5 inline-block rounded-xl bg-brand px-5 py-2.5 font-display text-sm font-bold text-on-brand"
        >
          {t("nav.allProducts")}
        </Link>
      </div>
    );
  }

  if (!pronto) {
    return <p className="py-16 text-center text-sm text-ink-2">{t("carrinho.aCarregar")}</p>;
  }

  if (itens.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-line-strong bg-surface px-6 py-16 text-center">
        <p className="font-display text-[15px] font-semibold">{t("carrinho.vazio")}</p>
        <p className="mt-1.5 text-sm text-ink-2">{t("carrinho.vazioCorpo")}</p>
        <Link
          href="/produtos"
          className="mt-5 inline-block rounded-xl bg-brand px-5 py-2.5 font-display text-sm font-bold text-on-brand"
        >
          {t("carrinho.verProdutos")}
        </Link>
      </div>
    );
  }

  const fresco = (ref: string) =>
    linhas?.find((l) => l.ref.trim().toUpperCase() === ref.trim().toUpperCase());

  const total = itens.reduce((soma, i) => {
    const l = fresco(i.ref);
    return soma + (l?.preco ?? i.preco) * i.qty;
  }, 0);

  const descontoPack = packSaving(itens.map(item => {
    const line = fresco(item.ref);
    return { role: line?.role ?? null, price: line?.preco ?? 0, qty: item.qty };
  }));
  const taxaEntrega = delivery && !itens.every(i => fresco(i.ref)?.shipsFree) ? cotarEntrega(provincia)!.taxa : 0;

  const indisponiveis = itens.filter((i) => {
    const l = fresco(i.ref);
    return l ? !l.existe || !l.emStock : false;
  });

  const precisaTransferencia = itens.some((i) => fresco(i.ref)?.noBalcao === false);
  const aEnviar = envio.fase === "enviar";
  const totalConfirmado = itens.every(item => fresco(item.ref)?.preco != null);

  return (
    <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
      {/* ── as linhas ─────────────────────────────────────────────────── */}
      <ul className="flex min-w-0 flex-1 flex-col gap-3">
        {itens.map((item) => {
          const l = fresco(item.ref);
          const preco = l?.preco ?? item.preco;
          const mudou = l?.preco !== undefined && l.preco !== item.preco;
          const morto = l ? !l.existe || !l.emStock : false;

          return (
            <li
              key={item.ref}
              className={[
                "flex flex-col gap-3 rounded-xl border bg-surface p-3.5 sm:flex-row sm:items-start",
                morto ? "border-warn/40 bg-warn-tint" : "border-line",
              ].join(" ")}
            >
              <div className="min-w-0 flex-1">
                {l?.marca ?? item.marca ? (
                  <p className="font-display text-[10.5px] font-semibold tracking-[0.07em] text-ink-3 uppercase">
                    {l?.marca ?? item.marca}
                  </p>
                ) : null}

                <Link
                  href={`/produtos/${refToPath(item.ref)}`}
                  className="text-[14px] leading-snug font-medium hover:underline"
                >
                  {l?.nome ?? item.nome}
                </Link>

                <p className="mt-0.5 font-mono text-[11px] text-ink-3">{item.ref}</p>

                {morto ? (
                  <p className="mt-1.5 text-[12.5px] font-semibold text-warn">
                    {t("carrinho.linhaIndisponivel")}
                  </p>
                ) : l?.noBalcao === false ? (
                  <p className="mt-1.5 text-[12.5px] text-ink-2">{t("carrinho.linhaTransferencia")}</p>
                ) : l?.noBalcao === true ? (
                  <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-ok-tint px-2 py-0.5 text-[11.5px] font-semibold text-ok">
                    <span aria-hidden className="size-1.5 rounded-full bg-current" />
                    {t("product.atCounter")}
                  </p>
                ) : null}
              </div>

              <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
                <div className="flex items-center gap-1 rounded-lg border border-line bg-surface-2 px-1">
                  <button
                    type="button"
                    onClick={() => alterarQty(item.ref, item.qty - 1)}
                    aria-label={t("carrinho.menos")}
                    className="grid size-7 place-items-center rounded text-ink-2 hover:bg-surface hover:text-ink"
                  >
                    −
                  </button>
                  <span className="w-7 text-center text-sm tnum">{item.qty}</span>
                  <button
                    type="button"
                    onClick={() => alterarQty(item.ref, Math.min(QTY_MAX, item.qty + 1))}
                    aria-label={t("carrinho.mais")}
                    className="grid size-7 place-items-center rounded text-ink-2 hover:bg-surface hover:text-ink"
                  >
                    +
                  </button>
                </div>

                <div className="text-right">
                  <p className="font-display text-[15px] font-extrabold tnum">
                    {formatPrice(preco * item.qty)}
                  </p>
                  {/* A price that moved between adding and now is said out loud.
                      Correcting it quietly is how a customer arrives at the
                      counter with a different number in their head. */}
                  {mudou ? (
                    <p className="text-[11.5px] text-warn tnum">
                      {t("carrinho.precoMudou")} {formatPrice(item.preco)}
                    </p>
                  ) : null}
                </div>

                <button
                  type="button"
                  onClick={() => remover(item.ref)}
                  className="text-[12.5px] text-ink-2 underline underline-offset-4 hover:text-ink"
                >
                  {t("carrinho.remover")}
                </button>
              </div>
            </li>
          );
        })}

        <button
          type="button"
          onClick={limpar}
          className="self-start text-[12.5px] text-ink-2 underline underline-offset-4 hover:text-ink"
        >
          {t("carrinho.limpar")}
        </button>
      </ul>

      {/* ── o pedido ──────────────────────────────────────────────────── */}
      <form
        className="w-full shrink-0 rounded-2xl border border-line bg-surface p-5 lg:w-[22rem]"
        onSubmit={async (event) => {
          event.preventDefault();
          const dados = new FormData(event.currentTarget);
          setEnvio({ fase: "enviar" });

          try {
            const resposta = await fetch("/api/reservas", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                itens: itens.map((i) => ({ ref: i.ref, qty: i.qty })),
                nome: String(dados.get("nome") ?? ""),
                telefone: String(dados.get("telefone") ?? ""),
                email: String(dados.get("email") ?? ""),
                nuit: String(dados.get("nuit") ?? ""),
                empresa: String(dados.get("empresa") ?? ""),
                ...(delivery ? { entrega: { provincia, morada: String(dados.get("morada") ?? "") } } : {}),
              }),
            });
            const corpo = await resposta.json();

            if (resposta.ok && corpo.ok) {
              setEnvio({
                fase: "feito",
                id: corpo.id,
                precisaTransferencia: Boolean(corpo.precisaTransferencia),
              });
              limpar();
            } else {
              setEnvio({ fase: "erro", erro: falhaDe(corpo.erro) });
            }
          } catch {
            setEnvio({ fase: "erro", erro: "envio" });
          }
        }}
      >
        <p className="font-display text-[16px] font-bold">{t("carrinho.pedido")}</p>

        <fieldset disabled={aEnviar} className="mt-4">
          <legend className="text-sm font-semibold">Como quer receber?</legend>
          <div className="mt-2 flex flex-wrap gap-3 text-sm">
            <label className="flex items-center gap-2"><input type="radio" name="rececao" checked={!delivery} onChange={() => setDelivery(false)} />Levantar na loja</label>
            <label className="flex items-center gap-2"><input type="radio" name="rececao" checked={delivery} onChange={() => setDelivery(true)} />Entrega ao domicílio</label>
          </div>
          {delivery ? (
            <div className="mt-3 space-y-3">
              <label className="flex flex-col gap-1 text-sm" htmlFor="delivery-provincia">Província
                <select id="delivery-provincia" value={provincia} onChange={(e) => setProvincia(e.target.value as ProvinciaId)} className="rounded-lg border border-line bg-surface-2 p-2 text-ink">
                  {PROVINCIAS.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
                </select>
              </label>
              <DeliveryMap value={provincia} taxa={taxaEntrega} />
              <label htmlFor="delivery-morada" className="flex flex-col gap-1 text-sm">Morada de entrega
                <textarea id="delivery-morada" name="morada" required minLength={8} maxLength={300} rows={3} autoComplete="street-address" placeholder="Distrito, bairro, rua, número e ponto de referência" className="rounded-lg border border-line bg-surface-2 p-2 text-ink" />
              </label>
            </div>
          ) : null}
        </fieldset>
        <div className="mt-4 space-y-1 text-sm text-ink-2" aria-live="polite">
          <p className="flex justify-between"><span>Subtotal dos artigos</span><span>{formatPrice(total)}</span></p>
          {descontoPack > 0 && <p className="flex justify-between text-brand-ink"><span>Desconto pack (15%)</span><strong>−{formatPrice(descontoPack)}</strong></p>}
          <p className="flex justify-between"><span>{delivery ? "Entrega" : "Levantamento na loja"}</span><span>{taxaEntrega === 0 ? "Grátis" : formatPrice(taxaEntrega)}</span></p>
        </div>

        <div className="mt-3 flex items-baseline justify-between border-y border-line py-3">
          <span className="text-[13px] text-ink-2">{totalConfirmado ? t("reserva.total") : "Total indicativo"}</span>
          <strong className="font-display text-[20px] font-extrabold tnum">
            {formatPrice(total - descontoPack + taxaEntrega)}
          </strong>
        </div>

        {!totalConfirmado ? (
          <p className="mt-2.5 rounded-lg bg-warn-tint px-3 py-2 text-[12.5px] text-warn">
            {t("carrinho.semConfirmacao")}
          </p>
        ) : null}

        {indisponiveis.length > 0 ? (
          <p className="mt-2.5 rounded-lg bg-warn-tint px-3 py-2 text-[12.5px] text-warn">
            {t("carrinho.temIndisponiveis")}
          </p>
        ) : null}

        {precisaTransferencia ? (
          <p className="mt-2.5 text-[12.5px] text-ink-2">{t("carrinho.algumTransferencia")}</p>
        ) : null}

        <div className="mt-4 flex flex-col gap-2.5">
          <Campo id="c-nome" name="nome" label={t("reserva.nome")} autoComplete="name" required />
          <Campo
            id="c-tel"
            name="telefone"
            label={t("reserva.telefone")}
            type="tel"
            autoComplete="tel"
            placeholder="84 123 4567"
            required
          />
          <Campo
            id="c-email"
            name="email"
            label={t("reserva.email")}
            type="email"
            autoComplete="email"
            required
          />
          <Campo
            id="c-nuit"
            name="nuit"
            label={t("reserva.nuit")}
            inputMode="numeric"
            placeholder="000000000"
          />

          {/* Honeypot: off-screen rather than hidden, because some bots skip
              display:none inputs and fill anything focusable. */}
          <input
            type="text"
            name="empresa"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            className="absolute left-[-9999px] size-px opacity-0"
          />
        </div>

        {envio.fase === "erro" ? (
          <p className="mt-2.5 rounded-lg bg-warn-tint px-3 py-2 text-[13px] text-warn">
            {t(MENSAGENS[envio.erro])}
          </p>
        ) : null}

        {/* ITENS_MAX, not QTY_MAX: what this caps is the number of *lines*, and
            it was comparing the line count against the per-line quantity limit.
            It never fired, so nobody saw it — at 21 lines the server would have
            400'd with nothing on screen to explain why. */}
        <button
          type="submit"
          disabled={aEnviar || indisponiveis.length > 0 || itens.length > PEDIDO_ITENS_MAX}
          className="mt-4 w-full rounded-xl bg-brand py-3 font-display text-[15px] font-bold
                     text-on-brand transition-opacity hover:opacity-90 disabled:opacity-50
                     focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {aEnviar ? t("reserva.aEnviar") : t("carrinho.pedir")}
        </button>

        <p className="mt-2.5 text-[12px] text-ink-2">{delivery ? "Pedido sujeito à confirmação de disponibilidade e entrega pela nossa equipa. Não é necessário pagar agora." : t("carrinho.rodape")}</p>
      </form>
    </div>
  );
}

function Campo({
  id,
  name,
  label,
  ...rest
}: {
  id: string;
  name: string;
  label: string;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label htmlFor={id} className="flex flex-col gap-1 text-[13px]">
      <span className="text-ink-2">{label}</span>
      <input
        id={id}
        name={name}
        {...rest}
        className="rounded-lg border border-line bg-surface-2 px-2.5 py-1.5 text-ink outline-none
                   placeholder:text-ink-3 focus:border-brand"
      />
    </label>
  );
}
