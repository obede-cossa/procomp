/**
 * The shop's own departments — what a customer in Maputo calls things, not what
 * PHC calls them.
 *
 * PHC's categories (ORIGINAIS, RECICLADOS, INFORMATICA, ACESSÓRIOS…) are an
 * accounting view: a laptop can sit under INFORMATICA, LAPTOPS or ACESSÓRIOS
 * depending on who created the article. The normalised product type is far more
 * reliable, so a department is simply a named group of product types.
 *
 * Wording follows how people actually talk here: "laptop", not "portátil";
 * "celular", not "telemóvel"; "mouse", not "rato".
 */

export interface Department {
  slug: string;
  name: string;
  /** Normalised product types (upper case, as the API returns them). */
  types: string[];
}

export const DEPARTMENTS: Department[] = [
  { slug: "laptops", name: "Laptops", types: ["PORTÁTIL", "PORTATIL", "LAPTOP", "NOTEBOOK"] },
  {
    slug: "computadores",
    name: "Computadores e desktops",
    types: ["DESKTOP", "ALL IN ONE", "IMAC", "COMPUTADOR", "SERVIDOR"],
  },
  { slug: "celulares", name: "Celulares", types: ["TELEMÓVEL", "TELEMOVEL", "MOBILE", "SMARTPHONE"] },
  { slug: "tablets", name: "Tablets e iPads", types: ["TABLET", "IPAD"] },
  { slug: "smartwatches", name: "Smartwatches", types: ["SMART WATCH", "SMARTWATCH"] },
  {
    slug: "audio",
    name: "Colunas e headphones",
    types: ["COLUNAS", "AUSCULTADORES", "HEADSET", "EARPHONE", "AIRPODS", "SOUND BAR"],
  },
  { slug: "tvs", name: "TVs e projectores", types: ["TV", "TV LED", "TELEVISORES", "PROJECTOR"] },
  { slug: "monitores", name: "Monitores", types: ["MONITOR"] },
  {
    slug: "impressoras",
    name: "Impressoras",
    types: ["IMPRESSORA", "LASERJET", "OFFICEJET", "THERMAL", "MULTIFUNÇÕES"],
  },
  {
    slug: "toners-tinteiros",
    name: "Toners e tinteiros",
    types: ["TONER", "TINTEIRO", "FITA", "FUSER FILM"],
  },
  {
    slug: "armazenamento",
    name: "Discos, flash e memórias",
    types: [
      "DISCO", "DISCO EXTERNO", "PEN / FLASH", "MEMÓRIA", "DIMM ( MEMORIA RAM)",
      "CARTÃO / LEITOR", "ENCLOSURE",
    ],
  },
  {
    slug: "redes",
    name: "Redes e Wi-Fi",
    types: ["REDE", "ACESS POINT", "ACCESS POINT", "ROUTER", "SWITCH"],
  },
  {
    slug: "energia",
    name: "UPS e energia",
    types: ["UPS", "POWER BANK", "CARREGADOR", "EXTENSÃO", "BATERIA", "FONTE ALIMENTAÇÃO"],
  },
  {
    slug: "acessorios",
    name: "Acessórios",
    types: [
      "ACESSÓRIOS", "CABO", "HDMI", "ADAPTADOR", "RATO", "TECLADO", "TECLADO + RATO",
      "WEBCAM", "HUB", "DOCKING STATION", "COOLERS", "KIT LIMPEZA", "SUPORTE",
      "MALAS E MOCHILAS", "CAPA TABLET", "PLACA DE VIDEO",
    ],
  },
  {
    slug: "seguranca",
    name: "Câmeras e segurança",
    types: ["CCTV", "CAMERA CCTV", "CÂMARA", "FECHADURA", "RELOGIO DE PONTO", "CADEADO"],
  },
  { slug: "software", name: "Software e antivírus", types: ["SOFTWARE", "OFFICE", "ANTIVIRUS"] },
  {
    slug: "escritorio",
    name: "Material de escritório",
    types: ["M.ESCRITORIO", "ARQUIVO", "CANETA", "SEPARADOR"],
  },
];

/** Everything that fits nowhere above — shown last, so nothing is unreachable. */
export const OTHER_DEPARTMENT: Department = { slug: "outros", name: "Outros artigos", types: [] };

const BY_TYPE = new Map<string, Department>(
  DEPARTMENTS.flatMap((d) => d.types.map((type) => [type, d] as const)),
);

export function departmentOf(productType: string | null | undefined): Department {
  return (productType && BY_TYPE.get(productType.toUpperCase())) || OTHER_DEPARTMENT;
}

export function departmentBySlug(slug: string | undefined): Department | undefined {
  if (!slug) return undefined;
  if (slug === OTHER_DEPARTMENT.slug) return OTHER_DEPARTMENT;
  return DEPARTMENTS.find((d) => d.slug === slug);
}

/* How the product types read to a customer. Anything missing is title-cased. */
const TYPE_LABELS: Record<string, string> = {
  "PORTÁTIL": "Laptops",
  "TELEMÓVEL": "Celulares",
  MOBILE: "Celulares",
  AUSCULTADORES: "Headphones",
  EARPHONE: "Earphones",
  HEADSET: "Headsets",
  AIRPODS: "AirPods",
  "SOUND BAR": "Soundbars",
  COLUNAS: "Colunas",
  RATO: "Mouse",
  "TECLADO + RATO": "Teclado + mouse",
  TECLADO: "Teclados",
  "PEN / FLASH": "Flash",
  DISCO: "Discos internos (HDD / SSD)",
  "DISCO EXTERNO": "Discos externos",
  "DIMM ( MEMORIA RAM)": "Memória RAM",
  "MEMÓRIA": "Memórias",
  "CARTÃO / LEITOR": "Cartões e leitores",
  "MALAS E MOCHILAS": "Mochilas e pastas",
  "CAPA TABLET": "Capas de tablet",
  "SMART WATCH": "Smartwatches",
  TONER: "Toners",
  TINTEIRO: "Tinteiros",
  FITA: "Fitas",
  "FUSER FILM": "Fuser film",
  TV: "TVs",
  "TV LED": "TVs LED",
  TELEVISORES: "TVs",
  PROJECTOR: "Projectores",
  "ALL IN ONE": "All-in-one",
  IMAC: "iMac",
  LASERJET: "LaserJet",
  OFFICEJET: "OfficeJet",
  THERMAL: "Impressoras térmicas",
  IMPRESSORA: "Impressoras",
  "ACESS POINT": "Access points",
  REDE: "Routers e rede",
  "POWER BANK": "Power banks",
  "FONTE ALIMENTAÇÃO": "Fontes de alimentação",
  "M.ESCRITORIO": "Material de escritório",
  "CAMERA CCTV": "Câmeras CCTV",
  "CÂMARA": "Câmeras",
  "RELOGIO DE PONTO": "Relógios de ponto",
  "PLACA DE VIDEO": "Placas de vídeo",
  "KIT LIMPEZA": "Kits de limpeza",
  "DOCKING STATION": "Docking stations",
};

export function typeLabel(productType: string): string {
  const known = TYPE_LABELS[productType.toUpperCase()];
  if (known) return known;
  const lower = productType.toLocaleLowerCase("pt");
  return lower.charAt(0).toLocaleUpperCase("pt") + lower.slice(1);
}

/** A brand as the API spells it is shouted ("KONICA MINOLTA"); keep that — it
    matches the box — but give the missing brand a readable name. */
export const NO_BRAND = "Sem marca";
