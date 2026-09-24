/**
 * The cart, in the browser and nowhere else.
 *
 * Pure module — no imports at all, and certainly nothing from `node:`. It is
 * read by a "use client" provider, and the panic that cost us an afternoon came
 * from exactly this line being crossed.
 *
 * What is stored, and what deliberately is not: the reference and the quantity
 * are the truth; the name and the price are a DISPLAY SNAPSHOT so the drawer
 * can render instantly without a round trip. Nothing downstream trusts the
 * snapshot. The cart page re-reads every line from the API, and the POST
 * re-reads it again server-side. A price that has sat in someone's browser for
 * a week is not a price this shop honours.
 */

export interface ItemCarrinho {
  ref: string;
  qty: number;
  /** Display only. Re-read from the API before it is ever shown as final. */
  nome: string;
  /** Display only. See above — never used to compute what anyone owes. */
  preco: number;
  marca?: string | null;
}

interface Guardado {
  /** Bumped when the shape changes, so an old cart is dropped instead of
      crashing a component that expects a field it does not have. */
  v: 1;
  itens: ItemCarrinho[];
}

export const CHAVE = "pc-carrinho";
export const QTY_MAX = 20;
export const ITENS_MAX = 25;

/**
 * Every access is wrapped. localStorage throws outright in a private window
 * with site data blocked, and an exception thrown while rendering a header
 * takes down every page on the site.
 */
export function ler(): ItemCarrinho[] {
  try {
    const cru = localStorage.getItem(CHAVE);
    if (!cru) return [];
    const dados = JSON.parse(cru) as Guardado;
    if (dados?.v !== 1 || !Array.isArray(dados.itens)) return [];
    return dados.itens.filter(
      (i) =>
        typeof i?.ref === "string" &&
        i.ref.length > 0 &&
        Number.isInteger(i.qty) &&
        i.qty > 0 &&
        i.qty <= QTY_MAX,
    );
  } catch {
    return [];
  }
}

export function gravar(itens: ItemCarrinho[]): void {
  try {
    const dados: Guardado = { v: 1, itens: itens.slice(0, ITENS_MAX) };
    localStorage.setItem(CHAVE, JSON.stringify(dados));
  } catch {
    // Quota, or a private window. The cart still works for this page view;
    // it just will not survive a refresh. Better than throwing at the user.
  }
}

/** Adding something already in the cart raises its quantity rather than
    creating a second line, which is what a person expects and what stops a
    cart of twelve identical toners. */
export function adicionar(itens: ItemCarrinho[], novo: ItemCarrinho): ItemCarrinho[] {
  const chave = novo.ref.trim().toUpperCase();
  const existente = itens.find((i) => i.ref.trim().toUpperCase() === chave);

  if (!existente) {
    if (itens.length >= ITENS_MAX) return itens;
    return [...itens, { ...novo, qty: Math.min(QTY_MAX, Math.max(1, novo.qty)) }];
  }

  return itens.map((i) =>
    i.ref.trim().toUpperCase() === chave
      ? { ...i, qty: Math.min(QTY_MAX, i.qty + novo.qty) }
      : i,
  );
}

export function alterarQty(itens: ItemCarrinho[], ref: string, qty: number): ItemCarrinho[] {
  const chave = ref.trim().toUpperCase();
  if (qty < 1) return remover(itens, ref);
  return itens.map((i) =>
    i.ref.trim().toUpperCase() === chave ? { ...i, qty: Math.min(QTY_MAX, qty) } : i,
  );
}

export function remover(itens: ItemCarrinho[], ref: string): ItemCarrinho[] {
  const chave = ref.trim().toUpperCase();
  return itens.filter((i) => i.ref.trim().toUpperCase() !== chave);
}

export function contar(itens: ItemCarrinho[]): number {
  return itens.reduce((soma, i) => soma + i.qty, 0);
}

/** Only ever used for the drawer's rough figure. The cart page and the email
    both compute the total from prices fetched at that moment. */
export function totalIndicativo(itens: ItemCarrinho[]): number {
  return itens.reduce((soma, i) => soma + i.preco * i.qty, 0);
}