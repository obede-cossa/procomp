import type { Product } from "@/lib/api";
import { departmentOf } from "@/lib/departments";

export function laptopSpecs(p: Product) {
  const hardware = ["laptops", "computadores"].includes(departmentOf(p.productType).slug);
  const name = hardware ? p.name.toUpperCase() : "";
  const cpu = name.match(/\b(?:CORE\s*)?(I[3579])(?:\s*-\s*(\d{4,5}[A-Z]{1,3}\d?))?\b/);
  const ryzen = name.match(/\bRYZEN\s+[3579](?:\s+\d{4}[A-Z]{1,3})?\b/);
  const disk = name.match(/\b(\d{2,4}|[1-8])\s*(GB|TB)?\s*SSD\b/) ?? name.match(/\bSSD\s+(\d{2,4}|[1-8])\s*(GB|TB)\b/);
  const diskGB = disk ? Number(disk[1]) * (disk[2] === "TB" ? 1024 : 1) : null;
  const remaining = disk ? name.replace(disk[0], "") : name;
  const explicit = remaining.match(/\b(?:RAM|DDR[345])\s*(\d+)\s*GB\b|\b(\d+)\s*GB\s*(?:RAM|DDR[345])\b/);
  const candidates = [...remaining.matchAll(/\b(4|8|12|16|24|32|48|64)\s*GB\b/g)];
  const ram = explicit ? Number(explicit[1] ?? explicit[2]) : disk && candidates.length === 1 ? Number(candidates[0][1]) : null;
  const processor = cpu ? ["Core " + cpu[1].toLowerCase(), cpu[2]].filter(Boolean).join("-") : ryzen?.[0] ?? null;
  return { processor, ram, diskGB, diskLabel: disk ? disk[1] + (disk[2] || "GB") + " SSD" : null };
}

export function compactName(p: Product) {
  return p.name.replace(/^(?:COMP\.NOTEBOOK|NOTEBOOK|DESKTOP|COLUNAS?|CELULAR)\s+/i, "").trim();
}
