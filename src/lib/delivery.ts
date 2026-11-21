export const PROVINCIAS = [
  { id: "maputo-cidade", nome: "Cidade de Maputo", x: 103, y: 418 },
  { id: "maputo", nome: "Maputo", x: 83, y: 393 },
  { id: "gaza", nome: "Gaza", x: 90, y: 337 },
  { id: "inhambane", nome: "Inhambane", x: 155, y: 331 },
  { id: "sofala", nome: "Sofala", x: 161, y: 246 },
  { id: "manica", nome: "Manica", x: 96, y: 237 },
  { id: "tete", nome: "Tete", x: 82, y: 162 },
  { id: "zambezia", nome: "Zambézia", x: 214, y: 193 },
  { id: "nampula", nome: "Nampula", x: 284, y: 135 },
  { id: "niassa", nome: "Niassa", x: 219, y: 75 },
  { id: "cabo-delgado", nome: "Cabo Delgado", x: 300, y: 56 },
] as const;

export type ProvinciaId = (typeof PROVINCIAS)[number]["id"];
export type CotacaoEntrega = { provincia: ProvinciaId; nome: string; origem: "Maputo" | "Pemba"; etapas: number; taxa: number };

// Each edge is one provincial border, not road distance or a transport route.
const VIZINHOS: Record<ProvinciaId, ProvinciaId[]> = {
  "maputo-cidade": ["maputo"],
  maputo: ["maputo-cidade", "gaza"],
  gaza: ["maputo", "inhambane", "manica"],
  inhambane: ["gaza", "manica", "sofala"],
  sofala: ["inhambane", "manica", "tete", "zambezia"],
  manica: ["gaza", "inhambane", "sofala", "tete"],
  tete: ["manica", "sofala", "zambezia"],
  zambezia: ["tete", "sofala", "niassa", "nampula"],
  nampula: ["zambezia", "niassa", "cabo-delgado"],
  niassa: ["zambezia", "nampula", "cabo-delgado"],
  "cabo-delgado": ["niassa", "nampula"],
};

export function cotarEntrega(id: unknown): CotacaoEntrega | null {
  const provincia = PROVINCIAS.find((p) => p.id === id);
  if (!provincia) return null;
  const fila: { id: ProvinciaId; origem: "Maputo" | "Pemba"; etapas: number }[] = [
    { id: "maputo", origem: "Maputo", etapas: 0 },
    { id: "maputo-cidade", origem: "Maputo", etapas: 0 },
    { id: "cabo-delgado", origem: "Pemba", etapas: 0 },
  ];
  const vistos = new Set<ProvinciaId>(fila.map((p) => p.id));
  for (let i = 0; i < fila.length; i++) {
    const atual = fila[i];
    if (atual.id === id) return { provincia: provincia.id, nome: provincia.nome, origem: atual.origem, etapas: atual.etapas, taxa: atual.etapas * 500 };
    for (const vizinho of VIZINHOS[atual.id]) {
      if (vistos.has(vizinho)) continue;
      vistos.add(vizinho);
      fila.push({ id: vizinho, origem: atual.origem, etapas: atual.etapas + 1 });
    }
  }
  return null;
}
