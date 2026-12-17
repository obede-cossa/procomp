import type { Metadata } from "next";
import localFont from "next/font/local";
import Link from "next/link";

import { CarrinhoProvider } from "@/components/CarrinhoProvider";
import { CategoryNav } from "@/components/CategoryNav";
import { CompareProvider } from "@/components/CompareProducts";
import { Icon, type IconName } from "@/components/Icon";
import { StoreHeader } from "@/components/StoreHeader";
import { ThemeScript } from "@/components/ThemeScript";
import { t } from "@/lib/i18n";
import "./globals.css";
import "./storefront.css";

const archivo = localFont({
  src: "../../public/fonts/archivo-latin.woff2",
  weight: "100 900",
  variable: "--font-archivo",
  display: "swap",
});

export const metadata: Metadata = {
  title: t("site.name"),
  description: t("site.tagline"),
};

/** The nav strip. Slugs are the shop departments in lib/departments.ts. */
const NAV: Array<{ label: string; href: string; icon: IconName }> = [
  { icon: "gift", label: "Natal & Ano Novo", href: "/#ofertas" },
  { icon: "apple", label: "Apple", href: "/apple" },
  { icon: "box", label: t("nav.all"), href: "/produtos" },
  { icon: "laptop", label: t("nav.laptops"), href: "/produtos?dept=laptops" },
  { icon: "phone", label: t("nav.phones"), href: "/produtos?dept=celulares" },
  { icon: "watch", label: "Smartwatches", href: "/produtos?dept=smartwatches" },
  { icon: "cartridge", label: t("nav.cartridges"), href: "/produtos?dept=toners-tinteiros" },
  { icon: "printer", label: t("nav.printers"), href: "/produtos?dept=impressoras" },
  { icon: "speaker", label: t("nav.audio"), href: "/produtos?dept=audio" },
  { icon: "disk", label: t("nav.storage"), href: "/produtos?dept=armazenamento" },
  { icon: "router", label: t("nav.network"), href: "/produtos?dept=redes" },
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
        <CarrinhoProvider><CompareProvider>
          <StoreHeader>
            <CategoryNav>
              {NAV.map(item => <Link key={item.href} href={item.href}><Icon name={item.icon} className="size-4" />{item.label}</Link>)}
              <Link href="/entregas"><Icon name="store" className="size-4" />Entregas e mapa</Link>
              <Link href="/#assistente"><Icon name="spark" className="size-4" />{t("ai.title")}</Link>
            </CategoryNav>
          </StoreHeader>

          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>

          <footer className="mt-10 bg-[#0a0d12] py-9 text-white">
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
        </CompareProvider></CarrinhoProvider>
      </body>
    </html>
  );
}
