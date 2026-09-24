import { readdirSync } from "node:fs";
import { join, posix } from "node:path";

/**
 * Product images, resolved from PHC's filename convention.
 *
 * PHC names them `<ref><n>` with a 1-based index and no separator:
 *
 *     PCOLJBLSTAGE320   →  PCOLJBLSTAGE3201.jpg
 *                          PCOLJBLSTAGE3202.jpg
 *                          PCOLJBLSTAGE3203.jpg
 *
 * WE ONLY EVER RESOLVE FORWARD, ref → filename. The reverse is ambiguous and
 * always will be: strip the trailing digit from `PCOLJBLSTAGE3201` and you
 * cannot tell whether the reference was `PCOLJBLSTAGE320` with image 1 or
 * `PCOLJBLSTAGE3201` with no index — and PHC references end in digits
 * constantly. Any code that parses a filename back into a reference is wrong.
 *
 * Forward resolution has exactly one collision, and the cap below removes it:
 * if product `X` had an 11th image it would be `X11`, which is also the first
 * image of a product whose reference is `X1`. Ten is far more images than any
 * product here has.
 */
const MAX_IMAGES = 10;

/** Served by Next from `public/`, so this is both the folder and the URL prefix. */
const FOLDER = "Produtos_Loja";

/** Only these are treated as images; anything else in the folder is ignored. */
const IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif"]);

const root = join(process.cwd(), "public", FOLDER);

/**
 * The folder is walked once, at module load, and kept in memory.
 *
 * Probing the filesystem per product per request would mean ten `stat` calls
 * for every card in a 24-product grid — 240 syscalls a page. One walk costs
 * less than a single one of those, and the files only change when someone adds
 * images and restarts.
 *
 * The walk is RECURSIVE. The folder as cloned from the server may well have
 * subfolders, and a flat `readdirSync` would silently find nothing — a bug that
 * looks exactly like "the filter is broken".
 *
 * Extensions are not assumed: the folder is 539 `.jpg` and one `.jpeg`, and
 * hardcoding `.jpg` would quietly lose that product. Keys are uppercased
 * because PHC references are case-insensitive but a Linux filesystem is not.
 */
interface Manifest {
  /** UPPERCASE basename → URL path, relative to the site root. */
  byName: Map<string, string>;
  /** Non-null when the folder could not be read at all. */
  error?: string;
  /** Files seen, including ones whose extension was rejected. */
  scanned: number;
}

function buildManifest(): Manifest {
  const byName = new Map<string, string>();
  let scanned = 0;

  const walk = (absolute: string, relative: string): void => {
    for (const entry of readdirSync(absolute, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        walk(join(absolute, entry.name), posix.join(relative, entry.name));
        continue;
      }
      scanned += 1;
      const dot = entry.name.lastIndexOf(".");
      if (dot <= 0) continue;
      if (!IMAGE_EXTENSIONS.has(entry.name.slice(dot).toLowerCase())) continue;

      const key = entry.name.slice(0, dot).toUpperCase();
      // First one wins, so a duplicate in a subfolder cannot shadow the real file.
      if (!byName.has(key)) {
        byName.set(key, posix.join(relative, entry.name));
      }
    }
  };

  try {
    walk(root, "");
  } catch (cause) {
    // No folder in this checkout — every product falls back to its coloured
    // tile. Not an error condition: a storefront with no images is the state we
    // shipped for weeks. The message is kept for the diagnostics route.
    return { byName, scanned, error: cause instanceof Error ? cause.message : String(cause) };
  }

  return { byName, scanned };
}

const manifest = buildManifest();

/** Ordered image URLs for a product. Empty when it has none. */
export function imagesFor(productRef: string): string[] {
  const key = productRef.trim().toUpperCase();
  const urls: string[] = [];

  for (let n = 1; n <= MAX_IMAGES; n += 1) {
    const file = manifest.byName.get(`${key}${n}`);
    // No `break`: a product whose `…1` was deleted but which still has `…2`
    // should show `…2` rather than nothing.
    if (file) urls.push(toUrl(file));
  }

  return urls;
}

/** The first image, or undefined. What a grid card needs. */
export function imageFor(productRef: string): string | undefined {
  return imagesFor(productRef)[0];
}

/** Whether a product has any photograph. What the "photographed only" filter needs. */
export function hasImage(productRef: string): boolean {
  const key = productRef.trim().toUpperCase();
  for (let n = 1; n <= MAX_IMAGES; n += 1) {
    if (manifest.byName.has(`${key}${n}`)) return true;
  }
  return false;
}

/** Each path segment encoded, but the slashes left alone. */
function toUrl(relativePath: string): string {
  const encoded = relativePath.split("/").map(encodeURIComponent).join("/");
  return `/${FOLDER}/${encoded}`;
}

/**
 * Everything the diagnostics route needs to answer "why is the filter not
 * working". Exported rather than logged because the answer depends on the
 * machine it is running on: the folder is read relative to `process.cwd()`,
 * which is wherever `next start` was launched from.
 */
export function imageManifestReport() {
  return {
    cwd: process.cwd(),
    folder: root,
    error: manifest.error ?? null,
    filesScanned: manifest.scanned,
    imagesIndexed: manifest.byName.size,
    sampleKeys: [...manifest.byName.keys()].slice(0, 15),
    sampleUrls: [...manifest.byName.values()].slice(0, 5).map(toUrl),
  };
}