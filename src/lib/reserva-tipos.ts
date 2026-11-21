/**
 * The half of the reservation that both sides can see.
 *
 * Kept apart from `reserva.ts` for one hard reason: that file imports
 * `node:fs/promises` to append the log, and `ReserveForm` is a client
 * component. Importing a single constant across that line drags Node built-ins
 * into the browser bundle, and Turbopack does not report it as a module error —
 * it panics, with a 500 on the page and a stack trace that says nothing about
 * the cause.
 *
 * So: anything the form needs lives here, and here stays pure. No fs, no path,
 * no process, no imports at all.
 */

import { cotarEntrega } from "@/lib/delivery";

export interface ItemPedido {
  ref: string;
  qty: number;
}

export interface ReservaInput {
  /** One line per article. The cart is the only way in, so this is always a
      list — even a single product arrives as a list of one. */
  itens: ItemPedido[];
  nome: string;
  telefone: string;
  email: string;
  nuit?: string;
  entrega?: { provincia: string; morada: string };
  /** Honeypot. A real person never fills this in; a bot fills in everything. */
  empresa?: string;
}

export type ReservaErro =
  | "ref"
  | "qty"
  | "nome"
  | "telefone"
  | "email"
  | "nuit"
  | "entrega"
  | "bot"
  | "limite"
  | "indisponivel";

export const QTY_MAX = 20;
export const ITENS_MAX = 25;

/*
  Mozambican mobile numbers are nine digits starting with 8 — 82/83/84 (Vodacom
  and Tmcel) and 85/86/87 (Movitel). Landlines start 21. Accepts +258, 258 or
  neither, with spaces and dashes anywhere, and stores one canonical form so the
  salesperson can paste it straight into a phone.
*/
const TELEFONE = /^(?:\+?258)?([28]\d{8})$/;

/* Nine digits. Mozambique's NUIT has no check digit that is safe to enforce. */
const NUIT = /^\d{9}$/;

/* Not RFC 5322 — that regex is famously unusable. This rejects what is
   obviously not an address and lets the mail server be the real judge. */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normalizarTelefone(raw: string): string | null {
  const match = TELEFONE.exec(raw.replace(/[\s\-().]/g, ""));
  return match ? `+258${match[1]}` : null;
}

/**
 * Field-level validation. Returns the first thing wrong, or null.
 *
 * Pure, so the form can run it for instant feedback later without the round
 * trip — but the server runs it again regardless, because validation that only
 * happens in a browser is decoration.
 */
export function validar(input: ReservaInput): ReservaErro | null {
  if (!input || typeof input !== "object") return "ref";
  if (input.entrega !== undefined && (
    !input.entrega || !cotarEntrega(input.entrega.provincia) ||
    typeof input.entrega.morada !== "string" || input.entrega.morada.trim().length < 8 ||
    input.entrega.morada.trim().length > 300
  )) return "entrega";
  if (input.empresa && input.empresa.trim() !== "") return "bot";

  if (!Array.isArray(input.itens) || input.itens.length === 0) return "ref";
  if (input.itens.length > ITENS_MAX) return "qty";

  for (const item of input.itens) {
    if (!item?.ref || item.ref.trim().length === 0) return "ref";
    if (!Number.isInteger(item.qty) || item.qty < 1 || item.qty > QTY_MAX) return "qty";
  }

  // The same article twice would produce two lines of the same thing in the
  // email and an ambiguous quantity at the counter.
  const refs = input.itens.map((i) => i.ref.trim().toUpperCase());
  if (new Set(refs).size !== refs.length) return "ref";

  if (!input.nome || input.nome.trim().length < 2 || input.nome.trim().length > 80) return "nome";
  if (!normalizarTelefone(input.telefone ?? "")) return "telefone";
  if (!input.email || !EMAIL.test(input.email.trim()) || input.email.length > 120) return "email";
  if (input.nuit && input.nuit.trim() !== "" && !NUIT.test(input.nuit.replace(/\s/g, ""))) {
    return "nuit";
  }
  return null;
}
