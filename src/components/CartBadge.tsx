"use client";

import Link from "next/link";

import { useCarrinho } from "@/components/CarrinhoProvider";
import { Icon } from "@/components/Icon";
import { t } from "@/lib/i18n";

/**
 * The header's bag, with a real count instead of the hardcoded 2 that has been
 * sitting there since the layout was first designed.
 *
 * Renders nothing in the badge until the cart has been read from localStorage —
 * showing 0 and then correcting it is a visible flicker on every page load.
 */
export function CartBadge() {
  const { quantidade, pronto } = useCarrinho();

  return (
    <Link
      href="/carrinho"
      aria-label={
        pronto && quantidade > 0
          ? `${t("nav.reservations")}: ${quantidade}`
          : t("nav.reservations")
      }
      className="relative grid size-9 place-items-center rounded-[10px] text-ink-2
                 hover:bg-surface-2 hover:text-ink"
    >
      <Icon name="bag" />
      {pronto && quantidade > 0 ? (
        <span
          className="absolute top-1.5 right-1.5 grid min-w-[15px] place-items-center rounded-full
                     bg-accent px-1 font-display text-[9px] font-bold text-on-accent tnum"
        >
          {quantidade > 99 ? "99+" : quantidade}
        </span>
      ) : null}
    </Link>
  );
}