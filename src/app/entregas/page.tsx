import type { Metadata } from "next";
import Link from "next/link";
import { DeliveryEstimator } from "@/components/DeliveryEstimator";

export const metadata: Metadata = { title: "Entregas em Moçambique · ProComputers" };

export default function EntregasPage() {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold text-brand-ink">De Maputo a Pemba</p>
        <h1 className="mt-1 font-display text-3xl font-bold">Entregas em todo Moçambique</h1>
      </div>
      <DeliveryEstimator />
      <Link href="/produtos" className="inline-block rounded-xl bg-brand px-5 py-3 font-semibold text-on-brand">Escolher produtos</Link>
    </div>
  );
}
