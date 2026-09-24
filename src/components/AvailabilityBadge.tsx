import type { AvailabilityBand } from "@/lib/api";
import { t } from "@/lib/i18n";

/**
 * A band, never a count. The number in `sa.stock` is accurate to the second the
 * query ran and wrong by the time the page renders, and publishing "3 left"
 * invites an argument at the counter that nobody can win.
 */
const styles: Record<AvailabilityBand, string> = {
  Available: "bg-ok-tint text-ok",
  Low: "bg-warn-tint text-warn",
  Unavailable: "bg-off-tint text-off",
};

export function AvailabilityBadge({ band }: { band: AvailabilityBand }) {
  return (
    <span
      className={[
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold",
        styles[band],
      ].join(" ")}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {t(`availability.${band}` as const)}
    </span>
  );
}
