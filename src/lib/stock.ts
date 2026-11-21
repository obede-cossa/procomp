import type { BranchAvailability } from "@/lib/api";

export function pickupAvailable(branch: BranchAvailability) {
  return branch.units != null ? branch.units > 0 : branch.band === "Available" || branch.band === "Low";
}

export function stockSummary(inStock: boolean, branches: BranchAvailability[]) {
  if (!inStock) return { label: "Sem stock", units: 0 };
  if (!branches.length) return { label: "Em stock · filial por confirmar", units: null };
  const ready = branches.filter(pickupAvailable);
  if (!ready.length) return { label: "Em stock · levantamento sob consulta", units: null };
  const named = [...new Set(ready.map(row => row.warehouseName))].join(" e ");
  const units = branches.every(row => row.units != null)
    ? branches.reduce((sum, row) => sum + Math.max(0, row.units ?? 0), 0) : null;
  return { label: "Disponível em " + named, units };
}
