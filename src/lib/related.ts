import { getProduct, listProducts, type Product } from "@/lib/api";

/**
 * What else to put in front of someone who is looking at one product.
 *
 * The usual answer — "customers also bought" — is not available to us: that
 * lives in `fi`/`ft`, a table scan measured in minutes, and no endpoint exposes
 * it. What we do have is better for this catalogue anyway, because PHC's own
 * reference scheme encodes the two relations a cartridge buyer actually cares
 * about, exactly and with no guessing:
 *
 *     OTOHPCF283A   O = Original,  TO = Toner,  HP,  CF283A
 *     PTOHPCF283A   P = Protoner (compatible), same cartridge
 *
 * One character apart. So "too expensive? the compatible is 2.390 MT instead of
 * 6.850 MT" is a lookup, not a recommendation engine — and it is the single most
 * useful sentence this shop can say, given four out of five cartridges on the
 * shelf are compatibles.
 *
 * Everything here degrades to nothing: a ref that does not fit the pattern, or
 * a sibling that is not in the catalogue, simply yields no block.
 */

/** [O|P] + [TO|TI|FI] + brand + model. Anything else is not a consumable. */
const CONSUMABLE = /^([OP])(TO|TI|FI)([A-Z0-9].*)$/i;

/**
 * The same cartridge from the other side: original ⇄ compatible.
 * Returns null for anything that is not a consumable reference.
 */
export function counterpartRef(ref: string): string | null {
  const match = CONSUMABLE.exec(ref.trim());
  if (!match) return null;

  const [, kind, media, rest] = match;
  const flipped = kind.toUpperCase() === "O" ? "P" : "O";
  return `${flipped}${media.toUpperCase()}${rest.toUpperCase()}`;
}

/*
  Colour sets. PHC writes them two ways and both are common:

      OTOHP415AB / AC / AM / AY        stem + one letter
      OTIBROLC67BK / 67C / 67M / 67Y   stem + BK/C/M/Y
      OTOHPCB541ACY / 542AYE / 543AMA  stem + two letters

  The stem must end in a digit or `A` (the tail of a model code such as 415A or
  LC67), which is what stops `OTOHPCF283A` being read as stem `OTOHPCF283` plus
  a colour. Longest tokens are tried first so CYAN never matches as C.
*/
const COLOUR_TAIL =
  /^(.{5,}?[0-9A])(BLACK|PRETO|CYAN|CIANO|MAGENTA|YELLOW|AMARELO|BK|CY|MA|YE|[BCMY])$/i;

/** The shared part of a colour set's references, or null if this isn't one. */
export function colourStem(ref: string): string | null {
  const match = COLOUR_TAIL.exec(ref.trim().toUpperCase());
  return match ? match[1] : null;
}

export interface Alternative {
  product: Product;
  /** Negative when the alternative is cheaper. */
  difference: number;
  /** Whole percent, always positive. */
  percent: number;
}

export interface Related {
  /** The same cartridge, original ⇄ compatible. The headline block. */
  alternative: Alternative | null;
  /** The rest of the colour set. */
  colours: Product[];
  /** Same type and brand, meaningfully cheaper. Only when there is no counterpart. */
  cheaper: Product[];
  /** Same product type, to keep browsing. */
  sameType: Product[];
}

const EMPTY: Related = { alternative: null, colours: [], cheaper: [], sameType: [] };

/** Cheaper by at least this much before it is worth calling it an alternative. */
const MEANINGFUL_SAVING = 0.08;

function describe(current: Product, other: Product): Alternative {
  const difference = other.price - current.price;
  return {
    product: other,
    difference,
    percent: current.price > 0 ? Math.round(Math.abs(difference / current.price) * 100) : 0,
  };
}

function withoutSelf(items: Product[], ref: string): Product[] {
  const self = ref.trim().toUpperCase();
  return items.filter((item) => item.ref.trim().toUpperCase() !== self);
}

export async function getRelated(product: Product): Promise<Related> {
  const sibling = counterpartRef(product.ref);
  const stem = colourStem(product.ref);

  /*
    Four independent lookups, fired together. Serialising them would stack four
    round trips onto a page that already waited for the product itself.

    The colour-set query goes through `q`, which the client deliberately does
    not cache — see listProducts. The API caches it for five minutes on its own
    side, so this costs a round trip and not a database hit.
  */
  const [siblingResult, colourResult, cheaperResult, typeResult] = await Promise.allSettled([
    sibling ? getProduct(sibling) : Promise.resolve(null),

    stem
      ? listProducts({ q: stem, inStock: true, pageSize: 12, sort: "price_asc" })
      : Promise.resolve(null),

    product.productType
      ? listProducts({
          type: product.productType,
          brand: product.brand ?? undefined,
          inStock: true,
          // Only things that actually undercut it; the API's floor is exclusive
          // of the product itself once we drop it below.
          maxPrice: Math.floor(product.price * (1 - MEANINGFUL_SAVING)),
          sort: "price_desc",
          pageSize: 8,
        })
      : Promise.resolve(null),

    product.productType
      ? listProducts({ type: product.productType, inStock: true, pageSize: 10 })
      : Promise.resolve(null),
  ]);

  // A dead API on a related-products rail must not take the product page down
  // with it. Every branch below treats a rejection as "no suggestions".
  const value = <T>(r: PromiseSettledResult<T>): T | null =>
    r.status === "fulfilled" ? r.value : null;

  const siblingDetail = value(siblingResult);
  const alternative =
    siblingDetail && siblingDetail.product.inStock
      ? describe(product, siblingDetail.product)
      : null;

  const colours = withoutSelf(value(colourResult)?.items ?? [], product.ref)
    // `q` matches the description too, so a stem that appears in someone else's
    // text can drag in an unrelated article. Requiring the stem in the reference
    // keeps the set honest.
    .filter((item) => stem !== null && item.ref.trim().toUpperCase().startsWith(stem))
    .slice(0, 6);

  const cheaper = alternative
    ? [] // the counterpart already answers "too expensive?", and better
    : withoutSelf(value(cheaperResult)?.items ?? [], product.ref).slice(0, 4);

  const sameType = withoutSelf(value(typeResult)?.items ?? [], product.ref)
    .filter((item) => !colours.some((c) => c.ref === item.ref))
    .filter((item) => item.ref !== alternative?.product.ref)
    .slice(0, 6);

  return { alternative, colours, cheaper, sameType };
}

export const NO_RELATED = EMPTY;