import { locale } from "@/lib/i18n";

/**
 * PHC references are not URL-safe. Real examples from this catalogue include
 * `PMALAPORTRED15"BLU`, `,PDVDND3520-D`, `~PIMPHP2605DN` and a reference that
 * is literally `&`. A forward slash would also be legal in PHC and would break
 * a single dynamic segment, which is why the detail route is a catch-all:
 * the ref is split on `/`, each part encoded, and rejoined on the way back.
 */
export function refToPath(ref: string): string {
  return ref.split("/").map(encodeURIComponent).join("/");
}

export function pathToRef(segments: string[]): string {
  return segments.map(decodeURIComponent).join("/");
}

/*
  Deliberately NOT Intl's currency style. `{ style: "currency", currency: "MZN" }`
  renders "MTn" — the transitional notation from the 2006 redenomination, which
  nobody in Mozambique has written in years. The symbol is "MT". Only the number
  goes through Intl, so grouping and decimals still follow pt-MZ.
*/
const number = new Intl.NumberFormat(locale, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatPrice(value: number): string {
  return `${number.format(value)} MT`;
}

export function formatUnits(value: number): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(value);
}

/**
 * No product in this catalogue has an image, and most will not for a long time.
 * Rather than a grey box with a broken frame, each card gets a deterministic
 * colour derived from its reference, so the grid has rhythm and a product stays
 * recognisable between visits. Replace this the day real photography exists.
 */
export function placeholderHue(ref: string): number {
  let hash = 0;
  for (let i = 0; i < ref.length; i += 1) {
    hash = (hash * 31 + ref.charCodeAt(i)) % 360;
  }
  return hash;
}

/*
  Words that appear on hundreds of products and identify none of them. Without
  this list every cartridge tile read "TO" or "TP" — "Toner Original", "Toner
  Protoner" — which is eight identical squares on a page where 55% of the stock
  is cartridges.
*/
const GENERIC_WORDS = new Set([
  "TONER", "TINTEIRO", "TINTEIROS", "CARTUCHO", "FITA",
  "ORIGINAL", "ORIGINAIS", "PROTONER", "COMPATIVEL", "COMPATÍVEL",
  "PRETO", "BLACK", "CYAN", "YELLOW", "MAGENTA", "AMARELO", "AZUL",
  "VERMELHO", "TRICOLOR", "COLOR", "COLOUR", "XL", "UN", "PARA", "COM", "DE",
]);

/**
 * A short label for the image placeholder.
 *
 * For a consumable the useful label is the model code, because that is what is
 * printed on the cartridge the customer is holding: CF259A, 415A, 953, 1106A.
 * So the token carrying the most digits wins — it is nearly always the model —
 * and initials are only the fallback for products that have no such code.
 */
export function placeholderLabel(name: string, ref: string): string {
  const tokens = name
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((word) => word.length > 0 && !GENERIC_WORDS.has(word.toUpperCase()));

  // The model code: most digits wins, ties go to the earliest token.
  let best: string | undefined;
  let bestDigits = 0;
  for (const token of tokens) {
    if (token.length > 8) continue;
    // A long run of pure digits is a supplier or EAN code, not a model. Real
    // model codes are either short numbers (17, 141, 953) or mixed with
    // letters (CF259A, M171, BC20). Without this, "( 55023002) RELOGIO
    // HUAWEI" labels itself 550230.
    if (/^\p{N}{5,}$/u.test(token)) continue;
    const digits = (token.match(/\p{N}/gu) ?? []).length;
    if (digits > bestDigits) {
      best = token;
      bestDigits = digits;
    }
  }
  if (best && bestDigits >= 2) {
    return best.slice(0, 6).toUpperCase();
  }

  // No model code — fall back to initials, ignoring purely numeric tokens so a
  // leading supplier code like "( 55023002) RELOGIO HUAWEI" reads RH, not 5R.
  const words = tokens.filter((word) => !/^\p{N}+$/u.test(word));
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  if (words.length === 1 && words[0].length >= 2) {
    return words[0].slice(0, 2).toUpperCase();
  }
  return ref.replace(/[^\p{L}\p{N}]/gu, "").slice(0, 2).toUpperCase() || "??";
}
