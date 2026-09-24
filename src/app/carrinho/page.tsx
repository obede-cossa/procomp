import type { Metadata } from "next";
import Link from "next/link";

import { CarrinhoPagina } from "@/components/CarrinhoPagina";
import { t } from "@/lib/i18n";

export const metadata: Metadata = {
  title: `${t("carrinho.titulo")} · ${t("site.name")}`,
};

/**
 * Server shell around a client cart.
 *
 * The cart lives in localStorage, so nothing here can render its contents —
 * this page exists to give it a URL, a heading and the page chrome, and hands
 * the rest to the client component.
 */
export default function Page() {
  return (
    <div className="flex flex-col gap-6">
      <nav className="flex flex-wrap items-center gap-1.5 text-[13px] text-ink-2">
        <Link href="/produtos" className="hover:text-ink">
          {t("list.title")}
        </Link>
        <span aria-hidden className="text-ink-3">/</span>
        <span className="font-medium text-ink">{t("carrinho.titulo")}</span>
      </nav>

      <div>
        <h1 className="font-display text-xl font-bold tracking-tight">{t("carrinho.titulo")}</h1>
        <p className="mt-0.5 text-[13px] text-ink-2">{t("carrinho.subtitulo")}</p>
      </div>

      <CarrinhoPagina />
    </div>
  );
}