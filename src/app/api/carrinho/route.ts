import { NextResponse } from "next/server";

import { ApiUnavailableError, getProduct } from "@/lib/api";
import { packRole } from "@/lib/setup";
import { pickupAvailable, stockSummary } from "@/lib/stock";
import { shipsFree } from "@/lib/merchandising";
import { ITENS_MAX } from "@/lib/reserva-tipos";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ erro: "formato" }, { status: 400 });
  }

  const refs =
    body && typeof body === "object" && "refs" in body
      ? (body as { refs: unknown }).refs
      : null;
  if (
    !Array.isArray(refs) ||
    refs.length === 0 ||
    refs.length > ITENS_MAX ||
    refs.some((ref) => typeof ref !== "string" || !ref.trim())
  ) {
    return NextResponse.json({ erro: "ref" }, { status: 400 });
  }

  try {
    const linhas = await Promise.all(
      refs.map(async (rawRef: string) => {
        const ref = rawRef.trim();
        const detalhe = await getProduct(ref, true);
        if (!detalhe) return { ref, existe: false, emStock: false };

        const { product, availability } = detalhe;
        const stock = stockSummary(product.inStock, availability);
        return {
          ref,
          role: packRole(product),
          shipsFree: shipsFree(product.ref),
          desconto: product.discountPercent,
          publicado: product.published,
          stockLabel: stock.label,
          pickupUnits: stock.units,
          campaignPickupLevel: detalhe.campaignPickupLevel,
          existe: true,
          nome: product.name,
          preco: product.price,
          marca: product.brand,
          tipo: product.productType,
          original: product.isOriginal,
          unidade: product.unit,
          emStock: product.inStock,
          noBalcao: availability.some(pickupAvailable),
        };
      }),
    );
    return NextResponse.json({ linhas });
  } catch (error) {
    if (error instanceof ApiUnavailableError) {
      return NextResponse.json({ erro: "indisponivel" }, { status: 503 });
    }
    throw error;
  }
}
