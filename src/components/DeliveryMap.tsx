import { cotarEntrega, PROVINCIAS, type ProvinciaId } from "@/lib/delivery";

const COORDENADAS: Record<ProvinciaId, [number, number]> = {
  "maputo-cidade": [-25.966, 32.583], maputo: [-25.962, 32.459],
  gaza: [-25.051, 33.644], inhambane: [-23.865, 35.383],
  sofala: [-19.843, 34.839], manica: [-19.116, 33.483],
  tete: [-16.157, 33.586], zambezia: [-17.878, 36.888],
  nampula: [-15.119, 39.266], niassa: [-13.313, 35.24],
  "cabo-delgado": [-12.974, 40.518],
};

export function DeliveryMap({ value, taxa }: { value: ProvinciaId; taxa?: number }) {
  const provincia = PROVINCIAS.find((p) => p.id === value)!;
  const cotacao = cotarEntrega(value)!;
  const fee = taxa ?? cotacao.taxa;
  const params = new URLSearchParams({
    bbox: "30,-27,42,-10", layer: "mapnik", marker: COORDENADAS[value].join(","),
  });
  return (
    <div className="mt-3 overflow-hidden rounded-xl border border-line bg-surface-2">
      <iframe key={value} title={`Mapa de entrega: ${provincia.nome}`}
        src={`https://www.openstreetmap.org/export/embed.html?${params}`}
        loading="lazy" referrerPolicy="strict-origin-when-cross-origin"
        className="h-96 w-full border-0" />
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line p-3 text-sm" aria-live="polite">
        <div><p className="font-semibold">{cotacao.nome}</p><p className="text-xs text-ink-2">A partir de {cotacao.origem}</p></div>
        <strong className="text-brand-ink">{fee === 0 ? "Entrega grátis" : `${fee.toLocaleString("pt-MZ")} MZN`}</strong>
      </div>
    </div>
  );
}
