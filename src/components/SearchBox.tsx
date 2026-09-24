"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

import { Icon } from "@/components/Icon";
import { t } from "@/lib/i18n";

/**
 * Debounced search. The term lives in the URL rather than in component state so
 * a search is shareable, survives a refresh, and the back button does what a
 * customer expects.
 *
 * It sits in the header now, so it always pushes to /produtos — searching from
 * the landing page has to land somewhere that can show results.
 */
export function SearchBox() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initial = searchParams.get("q") ?? "";

  const [value, setValue] = useState(initial);
  const [isPending, startTransition] = useTransition();
  const lastPushed = useRef(initial);

  useEffect(() => {
    // Keep the box in step when navigation changes the URL from elsewhere.
    setValue(searchParams.get("q") ?? "");
    lastPushed.current = searchParams.get("q") ?? "";
  }, [searchParams]);

  useEffect(() => {
    const trimmed = value.trim();
    if (trimmed === lastPushed.current) return;

    const timer = setTimeout(() => {
      lastPushed.current = trimmed;
      const params = new URLSearchParams(searchParams.toString());

      if (trimmed) params.set("q", trimmed);
      else params.delete("q");
      params.delete("page"); // a new term always starts at page one

      startTransition(() => {
        router.push(params.size ? `/produtos?${params}` : "/produtos");
      });
    }, 300);

    return () => clearTimeout(timer);
  }, [value, router, searchParams]);

  return (
    <div
      className="flex h-10 w-full items-center gap-2 rounded-full border border-line bg-surface-2
                 pr-1.5 pl-3.5 transition-colors focus-within:border-brand focus-within:ring-3
                 focus-within:ring-brand-tint"
    >
      <span className="shrink-0 text-ink-3">
        <Icon name="search" className="size-[18px]" strokeWidth={1.9} />
      </span>

      <label htmlFor="catalogue-search" className="sr-only">
        {t("search.label")}
      </label>
      <input
        id="catalogue-search"
        type="search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder={t("search.placeholder")}
        autoComplete="off"
        className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-3
                   [&::-webkit-search-cancel-button]:appearance-none"
      />

      {isPending ? (
        <span
          aria-hidden
          className="mr-1.5 size-3.5 shrink-0 animate-spin rounded-full border-2 border-line-strong
                     border-t-brand-ink"
        />
      ) : (
        <span
          aria-hidden
          className="grid size-7 shrink-0 place-items-center rounded-full bg-brand text-on-brand"
        >
          <Icon name="arrow" className="size-4" strokeWidth={2.2} />
        </span>
      )}
    </div>
  );
}
