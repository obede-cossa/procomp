import type { Product } from "@/lib/api";
import { departmentOf } from "@/lib/departments";

export type PackRole = "laptop" | "ups" | "accessory";
export const PACK_PERCENT = 15;

export function packRole(p: Product): PackRole | null {
  if (!p.inStock || !p.published || p.price <= 0) return null;
  if (departmentOf(p.productType).slug === "laptops" && (p.discountPercent ?? 0) > 0) return "laptop";
  if (p.productType?.toUpperCase() === "UPS" && /\bAPC\b/i.test([p.brand, p.name].join(" "))) return "ups";
  if (/^(RATO|MOUSE|MALAS E MOCHILAS)$/i.test(p.productType ?? "")) return "accessory";
  return null;
}

export interface PackLine { role: PackRole | null; price: number; qty: number }

// One unit of each category per pack. Prefer the highest eligible saving when several units qualify.
export function packSaving(lines: PackLine[]) {
  const groups = (["laptop", "ups", "accessory"] as const).map(role =>
    lines.filter(line => line.role === role).flatMap(line => Array<number>(line.qty).fill(Math.round(line.price * 100)))
      .sort((a, b) => b - a));
  const count = Math.min(...groups.map(group => group.length));
  const cents = groups.reduce((sum, group) => sum + group.slice(0, count).reduce((a, b) => a + b, 0), 0);
  return Math.round(cents * PACK_PERCENT / 100) / 100;
}
