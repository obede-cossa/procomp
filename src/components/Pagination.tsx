import Link from "next/link";

import { t } from "@/lib/i18n";
import { formatUnits } from "@/lib/product";

/**
 * Previous / next, plus where you are in the whole result set. The API returns a
 * total, so "page 3 of 12" is real rather than a guess — which matters when a
 * category holds three thousand products and the only other signal is whether
 * the next button is greyed out.
 */
export function Pagination({
  page,
  hasMore,
  total,
  pageSize,
  params,
}: {
  page: number;
  hasMore: boolean;
  total: number;
  pageSize: number;
  params: URLSearchParams;
}) {
  if (page === 1 && !hasMore) return null;

  const lastPage = Math.max(1, Math.ceil(total / pageSize));

  const href = (target: number) => {
    const next = new URLSearchParams(params.toString());
    if (target <= 1) next.delete("page");
    else next.set("page", String(target));
    return next.size ? `/produtos?${next}` : "/produtos";
  };

  const buttonClass =
    "rounded-md border border-line-strong px-3 py-1.5 text-sm text-ink " +
    "transition-colors hover:border-brand " +
    "";

  return (
    <nav className="flex items-center justify-between gap-4 pt-2" aria-label={t("list.page")}>
      {page > 1 ? (
        <Link href={href(page - 1)} className={buttonClass} rel="prev">
          ← {t("list.previous")}
        </Link>
      ) : (
        <span />
      )}

      <span className="text-sm text-ink-2 tabular-nums">
        {t("list.page")} {formatUnits(page)} {t("list.of")} {formatUnits(lastPage)}
      </span>

      {hasMore ? (
        <Link href={href(page + 1)} className={buttonClass} rel="next">
          {t("list.next")} →
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
