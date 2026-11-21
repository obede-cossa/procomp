import { appendFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";

import type { Product } from "@/lib/api";
import type { CotacaoEntrega } from "@/lib/delivery";
import { formatPrice } from "@/lib/product";
import { normalizarTelefone, QTY_MAX, validar } from "@/lib/reserva-tipos";

/*
  ⚠ SERVER ONLY. The `node:fs/promises` import above is the reason.

  Do not import anything from this file into a "use client" component, not even
  a constant — Turbopack does not report that as a module error, it panics, and
  the page 500s with a stack trace that points nowhere near the cause. The
  browser-safe half lives in `reserva-tipos.ts`; import from there.
*/

// Re-exported so server callers have one import, and so the two halves cannot
// drift into having separate copies of the same rule.
export { normalizarTelefone, QTY_MAX, validar };
export type { ItemPedido, ReservaErro, ReservaInput } from "@/lib/reserva-tipos";
export { ITENS_MAX } from "@/lib/reserva-tipos";

/**
 * Reserve-and-collect, v1: the request goes to a person, not to PHC.
 *
 * Deliberately no database. The decision was taken knowing the cost — no queue
 * view, no expiry job, no conversion rate — and the one failure it would
 * otherwise create is covered here instead: every request is appended to a
 * plain JSONL file BEFORE the mail is attempted, so an SMTP outage loses a
 * notification and never loses the customer.
 *
 * Nothing about the product comes from the browser. The form posts a reference
 * and a quantity; the name, the price and whether it is at the counter are all
 * re-read server-side from the catalogue API. A posted price is a suggestion
 * from a stranger.
 */

export interface ItemValidado {
  produto: Product;
  qty: number;
  /** True when this line can be collected today; false when it needs a
      transfer. For 125 of the 134 published articles, false. */
  noBalcao: boolean;
}

export interface ReservaValida {
  id: string;
  criadoEm: string;
  nome: string;
  telefone: string;
  email: string;
  nuit: string | null;
  itens: ItemValidado[];
  descontoPack?: number;
  entrega?: CotacaoEntrega & { morada: string };
}

export function totalDo(r: ReservaValida): number {
  return r.itens.reduce((soma, i) => soma + i.produto.price * i.qty, 0) - (r.descontoPack ?? 0) + (r.entrega?.taxa ?? 0);
}

/** True when any line has to be moved before the customer can collect. It is
    the one fact that changes what the salesperson does next. */
export function precisaTransferencia(r: ReservaValida): boolean {
  return r.itens.some((i) => !i.noBalcao);
}

/**
 * A short, readable identifier the customer can quote on the phone and the
 * salesperson can search their inbox for. Date first so a folder sorts
 * chronologically; four random characters so two requests in the same second
 * cannot collide.
 */
export function novoId(now = new Date()): string {
  const d = now.toISOString().slice(2, 10).replace(/-/g, "");
  const r = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `R-${d}-${r}`;
}

/* ===========================================================================
   Rate limiting, in memory
   ---------------------------------------------------------------------------
   Crude on purpose. With no database there is nowhere durable to count, so this
   holds timestamps per IP in the process and forgets everything on restart. It
   stops a bored person with a browser; it does not stop a determined one, and
   it does not work at all across more than one instance.

   That is a known and accepted limit of the no-storage decision, not an
   oversight. If abuse ever becomes real, the fix is a store, not a better map.
   ========================================================================= */
const JANELA_MS = 10 * 60 * 1000;
const MAX_POR_JANELA = 5;
const visitas = new Map<string, number[]>();

export function dentroDoLimite(ip: string, agora = Date.now()): boolean {
  const recentes = (visitas.get(ip) ?? []).filter((t) => agora - t < JANELA_MS);
  if (recentes.length >= MAX_POR_JANELA) {
    visitas.set(ip, recentes);
    return false;
  }
  recentes.push(agora);
  visitas.set(ip, recentes);

  // The map would otherwise grow for the life of the process.
  if (visitas.size > 5000) {
    for (const [chave, marcas] of visitas) {
      if (marcas.every((t) => agora - t >= JANELA_MS)) visitas.delete(chave);
    }
  }
  return true;
}

/* ===========================================================================
   The log
   ---------------------------------------------------------------------------
   One JSON object per line. Appended, never rewritten, so two requests landing
   at once cannot corrupt each other — an O_APPEND write of a line this short is
   atomic on every filesystem this will run on.

   This is not the database that was declined. It is the thing that stops a
   reservation disappearing when the mail server is down, and it happens to be
   the conversion data too, the day anyone wants it.
   ========================================================================= */
const LOG = process.env.RESERVAS_LOG ?? "./data/reservas.jsonl";

async function escrever(linha: unknown): Promise<void> {
  try {
    await mkdir(dirname(LOG), { recursive: true });
    await appendFile(LOG, JSON.stringify(linha) + "\n", "utf8");
  } catch (error) {
    // A failed log write must not fail the request — the customer's reservation
    // still reaches sales by mail, which is the part that matters.
    console.error("[reserva] nao foi possivel escrever no log:", error);
  }
}

export async function registarPedido(r: ReservaValida): Promise<void> {
  await escrever({
    evento: "pedido",
    id: r.id,
    em: r.criadoEm,
    total: totalDo(r),
    descontoPack: r.descontoPack ?? 0,
    entrega: r.entrega ?? null,
    precisaTransferencia: precisaTransferencia(r),
    itens: r.itens.map((i) => ({
      ref: i.produto.ref,
      nome: i.produto.name,
      preco: i.produto.price,
      qty: i.qty,
      noBalcao: i.noBalcao,
    })),
    cliente: { nome: r.nome, telefone: r.telefone, email: r.email, nuit: r.nuit },
  });
}

export async function registarEnvio(id: string, ok: boolean, erro?: string): Promise<void> {
  await escrever({
    evento: ok ? "enviado" : "falhou",
    id,
    em: new Date().toISOString(),
    ...(erro ? { erro } : {}),
  });
}

/* ===========================================================================
   The two messages
   ---------------------------------------------------------------------------
   Plain text as well as HTML, because a salesperson's mail client is whatever
   it is, and the text part is what a phone notification previews.
   ========================================================================= */

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function entregaTexto(r: ReservaValida): string {
  return r.entrega
    ? `Entrega: ${r.entrega.nome} · Origem: ${r.entrega.origem}\nMorada: ${r.entrega.morada}\nTaxa de entrega: ${formatPrice(r.entrega.taxa)}`
    : "Levantamento na loja (grátis)";
}

function entregaHtml(r: ReservaValida): string {
  return `<p style="white-space:pre-line">${esc(entregaTexto(r))}</p>`;
}

/**
 * To sales. This is the reservation — if only one of the two messages arrives,
 * it has to be this one, which is why it is sent first and why the customer is
 * only told "received" once it has.
 *
 * The transfer line is the point of the whole email and it is the first thing
 * in the body. Of the 134 articles the shop publishes, nine are at the counter;
 * for everything else somebody has to move stock before a customer can collect
 * it, and a salesperson reading this on a phone should know that before they
 * know anything else.
 */
export function emailVendas(r: ReservaValida) {
  const total = totalDo(r);
  const transferir = r.itens.filter((i) => !i.noBalcao);

  const aviso =
    transferir.length === 0
      ? "TUDO NO BALCÃO — pode ser separado hoje."
      : transferir.length === r.itens.length
        ? "NADA ESTÁ NO BALCÃO — todas as linhas precisam de transferência."
        : `${transferir.length} de ${r.itens.length} LINHAS PRECISAM DE TRANSFERÊNCIA.`;

  const linhaTexto = (i: ItemValidado, n: number) =>
    [
      `${n}. ${i.produto.ref}   x${i.qty}   ${formatPrice(i.produto.price * i.qty)}`,
      `   ${i.produto.name}`,
      [
        i.produto.brand,
        i.produto.productType,
        i.produto.isOriginal === true ? "Original" : null,
        i.produto.isOriginal === false ? "Compatível (Protoner)" : null,
      ]
        .filter(Boolean)
        .join(" · ")
        .replace(/^/, "   "),
      i.noBalcao ? "   no balcão" : "   >>> TRANSFERIR",
    ].join("\n");

  const texto = [
    `Pedido de reserva ${r.id}`,
    "",
    aviso,
    "",
    ...r.itens.map((i, n) => linhaTexto(i, n + 1) + "\n"),
    ...(r.descontoPack ? [`Desconto pack (15%): −${formatPrice(r.descontoPack)}`] : []),
    `TOTAL   ${formatPrice(total)}`,
    entregaTexto(r),
    "",
    `Cliente    ${r.nome}`,
    `Telefone   ${r.telefone}`,
    `Email      ${r.email}`,
    r.nuit ? `NUIT       ${r.nuit}` : null,
    "",
    `Pedido em  ${new Date(r.criadoEm).toLocaleString("pt-PT")}`,
    "",
    "Responde a este email para falar directamente com o cliente.",
  ]
    .filter((l) => l !== null)
    .join("\n");

  const linhaHtml = (i: ItemValidado) => `<tr>
      <td style="padding:8px 10px;border-top:1px solid #e2e5da;vertical-align:top">
        <strong style="font-family:monospace">${esc(i.produto.ref)}</strong><br>
        <span style="font-size:13px">${esc(i.produto.name)}</span><br>
        <span style="font-size:12px;color:#5a6067">${esc(
          [
            i.produto.brand,
            i.produto.productType,
            i.produto.isOriginal === true ? "Original" : null,
            i.produto.isOriginal === false ? "Compatível" : null,
          ]
            .filter(Boolean)
            .join(" · "),
        )}</span>
        ${
          i.noBalcao
            ? '<br><span style="font-size:12px;font-weight:600;color:#2f7d4f">no balcão</span>'
            : '<br><span style="font-size:12px;font-weight:700;color:#9a6b15">TRANSFERIR</span>'
        }
      </td>
      <td style="padding:8px 10px;border-top:1px solid #e2e5da;text-align:center;vertical-align:top">
        <strong>${i.qty}</strong>
      </td>
      <td style="padding:8px 10px;border-top:1px solid #e2e5da;text-align:right;vertical-align:top;white-space:nowrap">
        ${esc(formatPrice(i.produto.price * i.qty))}
      </td>
    </tr>`;

  const html = `<div style="font-family:system-ui,sans-serif;font-size:14px;color:#22252a;line-height:1.5">
  <p style="margin:0 0 4px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#8a9099">Pedido de reserva</p>
  <h2 style="margin:0 0 14px;font-size:20px">${esc(r.id)}</h2>
  <p style="margin:0 0 16px;padding:10px 12px;border-radius:8px;background:${
    transferir.length === 0 ? "#edf3e1;color:#55702e" : "#fbf1dc;color:#9a6b15"
  };font-weight:600">${esc(aviso)}</p>

  <table style="border-collapse:collapse;width:100%;max-width:560px">
    <tr style="font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:#8a9099">
      <td style="padding:0 10px 4px">Artigo</td>
      <td style="padding:0 10px 4px;text-align:center">Qtd</td>
      <td style="padding:0 10px 4px;text-align:right">Valor</td>
    </tr>
    ${r.itens.map(linhaHtml).join("")}
    ${r.descontoPack ? `<tr><td colspan="2">Desconto pack (15%)</td><td align="right">−${esc(formatPrice(r.descontoPack))}</td></tr>` : ""}
    <tr>
      <td colspan="2" style="padding:10px;border-top:2px solid #22252a;font-weight:700">TOTAL</td>
      <td style="padding:10px;border-top:2px solid #22252a;text-align:right;font-weight:700;white-space:nowrap">
        ${esc(formatPrice(total))}
      </td>
    </tr>
  </table>

  ${entregaHtml(r)}
  <table style="border-collapse:collapse;font-size:14px;margin-top:18px">
    <tr><td style="padding:3px 16px 3px 0;color:#5a6067">Cliente</td><td><strong>${esc(r.nome)}</strong></td></tr>
    <tr><td style="padding:3px 16px 3px 0;color:#5a6067">Telefone</td><td><a href="tel:${esc(r.telefone)}">${esc(r.telefone)}</a></td></tr>
    <tr><td style="padding:3px 16px 3px 0;color:#5a6067">Email</td><td><a href="mailto:${esc(r.email)}">${esc(r.email)}</a></td></tr>
    ${r.nuit ? `<tr><td style="padding:3px 16px 3px 0;color:#5a6067">NUIT</td><td>${esc(r.nuit)}</td></tr>` : ""}
  </table>

  <p style="margin:14px 0 0;color:#5a6067;font-size:13px">Responde a este email para falar directamente com o cliente.</p>
</div>`;

  const resumo =
    r.itens.length === 1
      ? r.itens[0].produto.ref
      : `${r.itens.length} artigos`;

  return { subject: `Reserva ${r.id} · ${resumo} · ${r.nome}`, text: texto, html };
}

/**
 * To the customer. Says "received", never "reserved".
 *
 * Nothing is held at this point — no PHC document exists, no stock has moved.
 * Telling someone their items are reserved and then having one sold at the
 * counter is the failure this whole design exists to avoid, so the wording
 * promises only what has actually happened: we have the request, a person will
 * answer.
 */
export function emailCliente(r: ReservaValida) {
  const total = totalDo(r);

  const texto = [
    `Olá ${r.nome},`,
    "",
    `Recebemos o teu pedido de reserva ${r.id}.`,
    "",
    ...r.itens.map(
      (i) => `${i.qty} x ${i.produto.name}\n    ${formatPrice(i.produto.price * i.qty)}`,
    ),
    "",
    ...(r.descontoPack ? [`Desconto pack (15%): −${formatPrice(r.descontoPack)}`] : []),
    `Total: ${formatPrice(total)}`,
    entregaTexto(r),
    "",
    "Um colega vai confirmar a disponibilidade e responder-te por telefone ou",
    "email. Só depois dessa confirmação os artigos ficam guardados em teu nome.",
    "",
    r.entrega ? "Não é preciso pagar nada agora. A equipa confirmará o prazo de entrega e a forma de pagamento." : "Não é preciso pagar nada agora — pagas ao balcão quando levantares.",
    "",
    "ProComputers · Maputo",
  ].join("\n");

  const html = `<div style="font-family:system-ui,sans-serif;font-size:15px;color:#22252a;line-height:1.55">
  <p style="margin:0 0 14px">Olá ${esc(r.nome)},</p>
  <p style="margin:0 0 14px">Recebemos o teu pedido de reserva <strong>${esc(r.id)}</strong>.</p>
  <table style="border-collapse:collapse;font-size:14px;margin:0 0 16px;width:100%;max-width:480px">
    ${r.itens
      .map(
        (i) => `<tr>
      <td style="padding:6px 10px 6px 0;border-top:1px solid #e2e5da">
        <strong>${i.qty} x</strong> ${esc(i.produto.name)}<br>
        <span style="font-family:monospace;font-size:12px;color:#8a9099">${esc(i.produto.ref)}</span>
      </td>
      <td style="padding:6px 0;border-top:1px solid #e2e5da;text-align:right;white-space:nowrap">
        ${esc(formatPrice(i.produto.price * i.qty))}
      </td>
    </tr>`,
      )
      .join("")}
    ${r.descontoPack ? `<tr><td>Desconto pack (15%)</td><td align="right">−${esc(formatPrice(r.descontoPack))}</td></tr>` : ""}
    <tr>
      <td style="padding:8px 10px 0 0;border-top:2px solid #22252a;font-weight:700">Total</td>
      <td style="padding:8px 0 0;border-top:2px solid #22252a;text-align:right;font-weight:700">
        ${esc(formatPrice(total))}
      </td>
    </tr>
  </table>
  <p style="margin:0 0 14px">Um colega vai confirmar a disponibilidade e responder-te por telefone ou email.
     Só depois dessa confirmação os artigos ficam guardados em teu nome.</p>
  ${entregaHtml(r)}
  <p style="margin:0 0 14px">${r.entrega ? "Não é preciso pagar nada agora. A equipa confirmará o prazo de entrega e a forma de pagamento." : "Não é preciso pagar nada agora — pagas ao balcão quando levantares."}</p>
  <p style="margin:18px 0 0;color:#5a6067;font-size:13px">ProComputers · Maputo</p>
</div>`;

  return { subject: `Pedido de reserva ${r.id} · ProComputers`, text: texto, html };
}
