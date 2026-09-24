"use client";

import { useEffect, useState } from "react";

import { Icon, type IconName } from "@/components/Icon";
import { t } from "@/lib/i18n";

/**
 * Light / dark / follow-the-system, cycled by one button.
 *
 * Three states rather than two, because two is a trap: once someone clicks
 * "dark" there is no way back to following the phone, which on a device that
 * switches at sunset is the setting most people actually want. The cycle is
 * system → light → dark → system, and the icon says which one is active.
 *
 * The value lives in localStorage under `pc-theme` and is applied to <html> as
 * `data-theme`. The CSS in globals.css does the rest: no stamp means the media
 * query decides, and a stamp beats it in both directions.
 *
 * Nothing here runs before first paint — the inline script in layout.tsx does
 * that. This component only renders the control and keeps it in step.
 */

type Choice = "system" | "light" | "dark";

const ORDER: Choice[] = ["system", "light", "dark"];
const ICONS: Record<Choice, IconName> = { system: "monitor", light: "sun", dark: "moon" };
const LABELS: Record<Choice, "theme.system" | "theme.light" | "theme.dark"> = {
  system: "theme.system",
  light: "theme.light",
  dark: "theme.dark",
};

export const THEME_KEY = "pc-theme";

function read(): Choice {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === "light" || stored === "dark") return stored;
  } catch {
    // Private window, or site data blocked. Following the system is the right
    // fallback and costs the visitor nothing.
  }
  return "system";
}

function apply(choice: Choice) {
  const root = document.documentElement;
  if (choice === "system") root.removeAttribute("data-theme");
  else root.setAttribute("data-theme", choice);

  try {
    if (choice === "system") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, choice);
  } catch {
    // The theme still applies for this page view; it just will not be
    // remembered. Better than throwing inside a click handler.
  }
}

export function ThemeToggle() {
  /*
    Starts as "system" on both server and client so the first client render
    matches the HTML React was given. The real value is read in an effect —
    reading localStorage during render would make the markup differ from the
    server's and trip a hydration mismatch, even though the inline script has
    already put the right theme on the page.
  */
  const [choice, setChoice] = useState<Choice>("system");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setChoice(read());
    setReady(true);
  }, []);

  const next = () => {
    const value = ORDER[(ORDER.indexOf(choice) + 1) % ORDER.length];
    setChoice(value);
    apply(value);
  };

  const label = t(LABELS[choice]);

  return (
    <button
      type="button"
      onClick={next}
      title={label}
      aria-label={`${t("theme.label")}: ${label}`}
      className="grid size-9 place-items-center rounded-[10px] text-ink-2 hover:bg-surface-2
                 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2
                 focus-visible:outline-accent"
    >
      {/* Until the effect has run, the icon would be guessing. Showing the
          system glyph and only then correcting it is a visible flicker, so the
          control simply holds its space for one frame. */}
      <span className={ready ? "" : "invisible"}>
        <Icon name={ICONS[choice]} />
      </span>
    </button>
  );
}