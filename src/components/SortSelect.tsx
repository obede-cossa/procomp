"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import type { SortKey } from "@/lib/api";
import { t } from "@/lib/i18n";
import { toParams, type CatalogFilters } from "@/lib/filters";

const OPTIONS: SortKey[] = ["name", "price_asc", "price_desc", "newest"];

export function SortSelect({ filters }: { filters: CatalogFilters }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <label className="flex items-center gap-2 text-sm text-ink-2">
      <span className="hidden sm:inline">{t("sort.label")}</span>
      <select
        id="catalogue-sort"
        value={filters.sort}
        disabled={isPending}
        onChange={(event) => {
          const next = toParams({
            ...filters,
            sort: event.target.value as SortKey,
            page: 1,
          });
          startTransition(() => {
            router.push(next.size ? `/produtos?${next}` : "/produtos");
          });
        }}
        className="rounded-md border border-line-strong bg-surface px-2 py-1.5 text-sm text-ink
                   disabled:opacity-60"
      >
        {OPTIONS.map((option) => (
          <option key={option} value={option}>
            {t(`sort.${option}` as const)}
          </option>
        ))}
      </select>
    </label>
  );
}
