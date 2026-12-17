"use client";

import { useSyncExternalStore } from "react";

import { Icon, type IconName } from "@/components/Icon";
import { t } from "@/lib/i18n";

type Choice = "system" | "light" | "dark";

const ORDER: Choice[] = ["system", "light", "dark"];
const ICONS: Record<Choice, IconName> = { system: "monitor", light: "sun", dark: "moon" };
const LABELS: Record<Choice, "theme.system" | "theme.light" | "theme.dark"> = {
  system: "theme.system",
  light: "theme.light",
  dark: "theme.dark",
};

export const THEME_KEY = "pc-theme";

function currentChoice(): Choice {
  const choice = document.documentElement.dataset.theme;
  return choice === "dark" || choice === "system" ? choice : "light";
}

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

function apply(choice: Choice) {
  document.documentElement.dataset.theme = choice;
  try {
    localStorage.setItem(THEME_KEY, choice);
  } catch {
    // The choice still applies for this visit when storage is blocked.
  }
}

export function ThemeToggle() {
  const choice = useSyncExternalStore(subscribe, currentChoice, () => null);
  const active = choice ?? "light";

  const next = () => {
    const value = ORDER[(ORDER.indexOf(active) + 1) % ORDER.length];
    apply(value);
  };

  const label = t(LABELS[active]);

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
      <span className={choice ? "" : "invisible"}>
        <Icon name={ICONS[active]} />
      </span>
    </button>
  );
}