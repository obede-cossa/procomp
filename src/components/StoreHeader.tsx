"use client";

import Link from "next/link";
import { Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { CartBadge } from "@/components/CartBadge";
import { Icon } from "@/components/Icon";
import { SearchBox } from "@/components/SearchBox";
import { ThemeToggle } from "@/components/ThemeToggle";
import { t } from "@/lib/i18n";

export function StoreHeader({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<"expanded" | "collapsed" | "opened">("expanded");
  const nav = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let previous = 0;
    function onScroll() {
      const current = Math.max(0, window.scrollY);
      if (current === previous) return;
      if (current <= 60 || current < previous) {
        setMode("expanded");
      } else if (!nav.current?.querySelector(":focus-visible")) {
        setMode("collapsed");
      }
      previous = current;
    }
    const frame = requestAnimationFrame(onScroll);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <header className="brand-header text-white" onKeyDown={event => {
      if (event.key === "Escape" && mode === "opened") {
        toggle.current?.focus();
        setMode("collapsed");
      }
    }}>
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-1.5 px-2 sm:gap-3 sm:px-4">
        <Link href="/" className="shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/procomputers-logo-white.png" alt="ProComputers"
            className="h-9 w-[clamp(4.5rem,20vw,10rem)] object-contain object-left" />
        </Link>
        <div className="min-w-0 flex-1">
          <Suspense><SearchBox /></Suspense>
        </div>
        {mode !== "expanded" && (
          <button ref={toggle} type="button" aria-label={t("nav.categories")}
            aria-controls="store-categories" aria-expanded={mode === "opened"}
            onClick={() => setMode(mode === "opened" ? "collapsed" : "opened")}
            className="flex h-9 shrink-0 items-center gap-1 rounded-full px-2 text-xs text-ink-2 hover:bg-surface-2">
            <span className="hidden sm:inline">{t("nav.categories")}</span>
            <Icon name="chevron" className={mode === "opened" ? "size-4 -rotate-90" : "size-4 rotate-90"} />
          </button>
        )}
        <div className="flex shrink-0 items-center gap-0.5">
          <span className="hidden sm:contents"><ThemeToggle /></span>
          <Link href="/produtos" aria-label={t("nav.account")}
            className="hidden size-9 place-items-center rounded-[10px] text-ink-2 hover:bg-surface-2 hover:text-ink sm:grid">
            <Icon name="user" />
          </Link>
          <CartBadge />
        </div>
      </div>
      <nav id="store-categories" ref={nav} aria-label={t("nav.categories")} inert={mode === "collapsed"}>
        {children}
      </nav>
    </header>
  );
}
