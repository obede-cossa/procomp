import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";

import { AiBar } from "@/components/AiBar";
import { CarrinhoProvider } from "@/components/CarrinhoProvider";
import { CartBadge } from "@/components/CartBadge";
import { Icon } from "@/components/Icon";
import { SearchBox } from "@/components/SearchBox";
import { ThemeScript } from "@/components/ThemeScript";
import { ThemeToggle } from "@/components/ThemeToggle";
import { t } from "@/lib/i18n";
import "./globals.css";

/*
  The one web font on the page, and the only place the byte cost is spent.

  Two weights, latin subset, self-hosted by next/font at build time — no
  third-party request, no layout shift, ~50KB total. Body text stays on the
  system stack (see globals.css). Adding a weight here is not free; check the
  cost before you do.
*/
const archivo = Archivo({
  subsets: ["latin"],
  weight: ["600", "800"],
  variable: "--font-archivo",
  display: "swap",
});

export const metadata: Metadata = {
  title: t("site.name"),
  description: t("site.tagline"),
};

/** The nav strip. Codes match `category_code` in ecom.vw_categories. */
const NAV: Array<{ label: string; href: string }> = [
  { label: t("nav.all"), href: "/produtos" },
  { label: t("nav.cartridges"), href: "/produtos?type=TONER" },
  { label: t("nav.phones"), href: "/produtos?type=TELEM%C3%93VEL" },
  { label: t("nav.laptops"), href: "/produtos?type=PORT%C3%81TIL" },
  { label: t("nav.audio"), href: "/produtos?type=COLUNAS" },
  { label: t("nav.printers"), href: "/produtos?type=IMPRESSORA" },
  { label: t("nav.storage"), href: "/produtos?type=DISCO" },
  { label: t("nav.network"), href: "/produtos?type=REDE" },
];

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    /*
      suppressHydrationWarning because <ThemeScript /> puts data-theme on <html>
      before React hydrates. Without it, React finds an attribute the server
      never sent and warns on every page load. No <head> here on purpose —
      Next builds it from `metadata`, and the theme script arrives through the
      server stream rather than as a rendered element.
    */
    <html
      lang="pt"
      className={`h-full antialiased ${archivo.variable}`}
      suppressHydrationWarning
    >
      <body className="brand-canvas flex min-h-full flex-col bg-page text-ink">
        {/* Renders nothing. Its only job is to put the theme script into
            the <head> of the streamed HTML — see ThemeScript.tsx. */}
        <ThemeScript />

        {/*
          The cart lives in localStorage, so the badge in the header and the
          button on a product page have to read the same state — and neither is
          anywhere near the other in the tree. One provider around everything is
          the whole of it. `children` stays server-rendered: passing server
          components as children to a client component does not pull them into
          the browser bundle.
        */}
        <CarrinhoProvider>
          <header className="brand-header sticky top-0 z-40 border-b border-white/15 bg-[linear-gradient(110deg,#22252a_0%,#343348_48%,#55702e_100%)] text-white shadow-xl shadow-ink/20">
            <div className="mx-auto flex w-full max-w-6xl items-center gap-3.5 px-4 py-3">
              <Link href="/" className="flex shrink-0 items-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/procomputers-logo-white.png"
                  alt="ProComputers — Tecnologia mais à frente"
                  className="h-11 w-[clamp(9rem,20vw,13rem)] object-contain object-left"
                />
              </Link>

              <div className="min-w-0 flex-1">
                <Suspense>
                  <SearchBox />
                </Suspense>
              </div>

              <div className="flex shrink-0 items-center gap-0.5">
                <ThemeToggle />
                <Link
                  href="/produtos"
                  aria-label={t("nav.account")}
                  className="grid size-9 place-items-center rounded-[10px] text-white/75 hover:bg-white/15 hover:text-white"
                >
                  <Icon name="user" />
                </Link>
                <CartBadge />
              </div>
            </div>

            {/* Scrolls sideways on a phone rather than wrapping to three rows. */}
            <nav aria-label={t("nav.categories")} className="no-bar overflow-x-auto border-t border-white/10 bg-black/25 text-white">
              <div className="mx-auto flex w-full max-w-6xl gap-0.5 px-4 whitespace-nowrap">
                {NAV.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="border-b-2 border-transparent px-3 py-2.5 text-[13.5px] font-semibold
                               hover:border-brand hover:bg-white/10"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </nav>
          </header>

          <div className="brand-ticker overflow-hidden bg-brand py-2 text-on-brand">
            <div className="brand-ticker-track flex w-max items-center gap-8 font-display text-[11px] font-extrabold tracking-[.14em] uppercase">
              {[0, 1].map((copy) => (
                <div key={copy} aria-hidden={copy === 1} className="flex items-center gap-8">
                  <span>Stock real</span><span className="text-accent">●</span>
                  <span>Reserva online</span><span className="text-accent">●</span>
                  <span>Pagamento ao balcão</span><span className="text-accent">●</span>
                  <span>Levantamento em Maputo</span><span className="text-accent">●</span>
                </div>
              ))}
            </div>
          </div>

          <AiBar />

          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>

          <footer className="mt-10 bg-[linear-gradient(120deg,#22252a,#3e3a64_55%,#55702e)] py-9 text-white">
            <div
              className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4
                         px-4 text-[13px] text-white/75"
            >
              <div className="flex items-center gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/procomputers-logo-white.png" alt="ProComputers" className="h-12 w-48 object-contain object-left" />
                <p>{t("footer.legal")}</p>
              </div>
              <div className="flex flex-wrap gap-4">
                <Link href="/produtos" className="hover:text-white">
                  {t("footer.howItWorks")}
                </Link>
                <Link href="/produtos" className="hover:text-white">
                  {t("footer.contact")}
                </Link>
              </div>
            </div>
          </footer>
        </CarrinhoProvider>
      </body>
    </html>
  );
}
