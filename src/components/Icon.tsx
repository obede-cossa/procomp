/**
 * One small icon set, drawn here rather than pulled from a package.
 *
 * Every glyph is a stroked 24×24 path on `currentColor`, so an icon inherits
 * whatever colour its container has and needs no dark-mode twin. The set is
 * deliberately short — these are the shapes this catalogue actually needs, and
 * a dependency for eleven paths is not worth the bytes on a Maputo connection.
 *
 * `product` maps a normalised PHC product type (TONER, PORTÁTIL, COLUNAS…) to
 * the nearest glyph, and is what ProductThumb falls back to when an article has
 * no photograph.
 */

export type IconName =
  | "search"
  | "arrow"
  | "chevron"
  | "sun"
  | "moon"
  | "monitor"
  | "spark"
  | "gift"
  | "apple"
  | "store"
  | "clock"
  | "user"
  | "bag"
  | "tag"
  | "phone"
  | "laptop"
  | "desktop"
  | "speaker"
  | "tv"
  | "printer"
  | "cartridge"
  | "headphones"
  | "watch"
  | "router"
  | "disk"
  | "keyboard"
  | "mouse"
  | "cable"
  | "battery"
  | "box";

const PATHS: Record<IconName, React.ReactNode> = {
  apple: <path fill="currentColor" stroke="none" d="M17.1 2c.2 1.4-.5 2.8-1.4 3.7-.8.9-2.1 1.5-3.3 1.4-.2-1.3.5-2.6 1.3-3.5.9-.9 2.3-1.6 3.4-1.6ZM19.8 16.8c-.4 1-1 2.2-1.8 3.2-.7 1-1.6 2-2.8 2-1.1 0-1.6-.7-3-.7s-2 .7-3 .7c-1.2 0-2.1-1.1-2.9-2.2C4.2 17 2.8 12.5 4.8 9.4 5.7 8 7.1 7.1 8.8 7.1c1.2 0 2.3.8 3.1.8.8 0 2.2-1 3.7-.9 1.6.1 2.9.8 3.8 2-3.2 1.9-2.7 6.4.4 7.8Z" />,
  gift: <><rect x="3" y="8" width="18" height="4" rx="1" /><path d="M5 12v9h14v-9M12 8v13M12 8H9a3 3 0 1 1 3-3v3Zm0 0h3a3 3 0 1 0-3-3v3Z" /></>,
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6.8" />
      <path d="M15.6 15.6 21 21" />
    </>
  ),
  arrow: <path d="M4.5 12h15M13.5 6l6 6-6 6" />,
  chevron: <path d="m9 5 7 7-7 7" />,
  sun: (
    <>
      <circle cx="12" cy="12" r="4.2" />
      <path d="M12 2.2v2.4M12 19.4v2.4M2.2 12h2.4M19.4 12h2.4M5.1 5.1l1.7 1.7M17.2 17.2l1.7 1.7M18.9 5.1l-1.7 1.7M6.8 17.2l-1.7 1.7" />
    </>
  ),
  moon: <path d="M20.5 14.3A8.8 8.8 0 0 1 9.7 3.5a8.8 8.8 0 1 0 10.8 10.8z" />,
  monitor: (
    <>
      <rect x="2.5" y="3.8" width="19" height="13" rx="2" />
      <path d="M8.5 20.5h7M12 16.8v3.7" />
    </>
  ),
  spark: (
    <>
      <path d="M12 2.5l1.9 5.4 5.4 1.9-5.4 1.9L12 17.1l-1.9-5.4-5.4-1.9 5.4-1.9z" />
      <path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" />
    </>
  ),
  store: (
    <>
      <path d="M3.5 9.5h17V20h-17z" />
      <path d="M2.5 9.5 4.1 4h15.8l1.6 5.5" />
      <path d="M9.5 20v-6h5v6" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.8" />
      <path d="M12 7v5.3l3.2 2" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="3.8" />
      <path d="M4.6 20.2a7.6 7.6 0 0 1 14.8 0" />
    </>
  ),
  bag: (
    <>
      <path d="M4.5 7.5h15l-1.2 12.2a1.6 1.6 0 0 1-1.6 1.4H7.3a1.6 1.6 0 0 1-1.6-1.4z" />
      <path d="M8.6 10V6.4a3.4 3.4 0 0 1 6.8 0V10" />
    </>
  ),
  tag: (
    <>
      <path d="M2.8 12.4V3.2H12l9 9-9.2 9.2z" />
      <circle cx="7" cy="7.4" r="1.5" />
    </>
  ),
  phone: (
    <>
      <rect x="7" y="2" width="10" height="20" rx="2.4" />
      <path d="M11 18.6h2" />
    </>
  ),
  laptop: (
    <>
      <rect x="3.5" y="4.5" width="17" height="11" rx="1.6" />
      <path d="M2 18.5h20" />
    </>
  ),
  desktop: (
    <>
      <rect x="3" y="2.5" width="8.5" height="19" rx="1.8" />
      <path d="M6 6.5h2.5M6 9.5h2.5" />
      <circle cx="7.25" cy="17.5" r="1.3" />
      <rect x="14" y="7" width="7" height="10" rx="1.4" />
    </>
  ),
  speaker: (
    <>
      <rect x="6" y="2.5" width="12" height="19" rx="2.4" />
      <circle cx="12" cy="15" r="3.2" />
      <circle cx="12" cy="7" r="1.4" />
    </>
  ),
  tv: (
    <>
      <rect x="2.5" y="4" width="19" height="12.5" rx="1.8" />
      <path d="M8 20.5h8M12 16.5v4" />
    </>
  ),
  printer: (
    <>
      <path d="M7 9V3.5h10V9" />
      <rect x="3" y="9" width="18" height="7.5" rx="1.8" />
      <rect x="7" y="14" width="10" height="6.5" rx="1" />
    </>
  ),
  cartridge: (
    <>
      <rect x="2.5" y="7" width="19" height="10" rx="2" />
      <path d="M7 11.5h7" />
      <circle cx="17.5" cy="12" r="1.3" />
    </>
  ),
  headphones: (
    <>
      <path d="M4 14v-2a8 8 0 0 1 16 0v2" />
      <rect x="2.5" y="13.5" width="4.5" height="7" rx="2" />
      <rect x="17" y="13.5" width="4.5" height="7" rx="2" />
    </>
  ),
  watch: (
    <>
      <rect x="6.5" y="6.5" width="11" height="11" rx="3" />
      <path d="M9 6.5v-4h6v4M9 17.5v4h6v-4" />
    </>
  ),
  router: (
    <>
      <rect x="2.5" y="13" width="19" height="7" rx="2" />
      <path d="M6 16.5h.01M9.5 16.5h.01" />
      <path d="M8 9.5a5.5 5.5 0 0 1 8 0M11 6.5a9.5 9.5 0 0 1 2 0" />
    </>
  ),
  disk: (
    <>
      <rect x="2.5" y="5" width="19" height="14" rx="2" />
      <circle cx="12" cy="12" r="3.6" />
      <circle cx="12" cy="12" r=".8" />
    </>
  ),
  keyboard: (
    <>
      <rect x="2" y="6.5" width="20" height="11" rx="2" />
      <path d="M6 10h.01M9.5 10h.01M13 10h.01M16.5 10h.01M8 14h8" />
    </>
  ),
  mouse: (
    <>
      <rect x="7" y="2.5" width="10" height="19" rx="5" />
      <path d="M12 6.5v3.5" />
    </>
  ),
  cable: (
    <>
      <path d="M5 21v-4.5a4 4 0 0 1 4-4h6a4 4 0 0 0 4-4V3" />
      <rect x="2.5" y="2.5" width="5" height="4" rx="1" />
      <rect x="16.5" y="17.5" width="5" height="4" rx="1" />
    </>
  ),
  battery: (
    <>
      <rect x="3" y="6.5" width="16" height="11" rx="2.4" />
      <path d="M21.5 10.5v3" />
      <path d="M6.5 10.5h5" />
    </>
  ),
  box: (
    <>
      <path d="M12 2.8 21 7.4v9.2L12 21.2 3 16.6V7.4z" />
      <path d="M3 7.4 12 12l9-4.6M12 12v9.2" />
    </>
  ),
};

/**
 * PHC's `usr4`, once normalised through ecom.type_map, lands on a couple of
 * hundred distinct values. These are the ones that carry stock; anything else
 * falls through to the parcel glyph, which reads as "a product" rather than as
 * a wrong guess.
 */
const BY_TYPE: Array<[RegExp, IconName]> = [
  [/TONER|TINTEIRO|FITA|FUSER/, "cartridge"],
  [/IMPRESSORA|MULTIFUN|SCANNER/, "printer"],
  [/TELEM|SMARTPHONE|CELULAR|IPHONE/, "phone"],
  [/PORT[ÁA]TIL|NOTEBOOK|LAPTOP|MACBOOK/, "laptop"],
  [/DESKTOP|COMPUTADOR|WORKSTATION|SERVIDOR/, "desktop"],
  [/COLUNA|SOUND ?BAR|SOM/, "speaker"],
  [/TV|TELEVIS|MONITOR|PROJEC/, "tv"],
  [/AUSCULT|AURICULAR|HEADPHONE|HEADSET|BUDS/, "headphones"],
  [/REL[ÓO]GIO|WATCH|SMARTWATCH/, "watch"],
  [/ROUTER|SWITCH|REDE|ACCESS ?POINT/, "router"],
  [/DISCO|SSD|HDD|PEN|CART[ÃA]O|MEM[ÓO]RIA|DIMM/, "disk"],
  [/TECLADO/, "keyboard"],
  [/RATO|MOUSE/, "mouse"],
  [/CABO|ADAPTADOR|EXTENS/, "cable"],
  [/POWER ?BANK|CARREGADOR|UPS|BATERIA/, "battery"],
];

export function iconForType(productType?: string | null): IconName {
  if (!productType) return "box";
  const upper = productType.toUpperCase();
  for (const [pattern, name] of BY_TYPE) {
    if (pattern.test(upper)) return name;
  }
  return "box";
}

export function Icon({
  name,
  className = "size-5",
  strokeWidth = 1.7,
}: {
  name: IconName;
  className?: string;
  strokeWidth?: number;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {PATHS[name]}
    </svg>
  );
}
