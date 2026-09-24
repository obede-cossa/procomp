"use client";

import { useState } from "react";

import { Icon } from "@/components/Icon";
import { t } from "@/lib/i18n";

/**
 * The assistant bar.
 *
 * It is the design, not the feature: there is no model behind it yet. Rather
 * than fake an answer, submitting says so. That keeps the bar honest if it goes
 * in front of a customer before the backend exists, and it means the day the
 * endpoint lands, the only change here is replacing `setShowNote(true)` with
 * the call.
 *
 * The chips are the real reason it earns its place on the page: a customer who
 * does not know what to ask a search box does know how to press "que toner
 * serve na minha impressora".
 */

const PROMPTS = [
  "ai.promptToner",
  "ai.promptBudget",
  "ai.promptSpeaker",
  "ai.promptDifference",
] as const;

export function AiBar() {
  const [value, setValue] = useState("");
  const [showNote, setShowNote] = useState(false);

  return (
    <div className="relative overflow-hidden border-b border-accent/30 bg-[linear-gradient(105deg,var(--accent)_0%,#605b93_55%,var(--brand)_140%)] text-white">
      <span aria-hidden className="absolute -top-16 left-[12%] size-40 rounded-full bg-white/10 blur-2xl" />
      <div className="mx-auto w-full max-w-6xl px-4 py-3.5">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setShowNote(true);
          }}
          className="relative flex h-12 items-center gap-2.5 rounded-full border border-white/40 bg-white
                     pr-1.5 pl-3.5 text-ink shadow-xl shadow-black/15
                     focus-within:border-brand focus-within:ring-3 focus-within:ring-white/25"
        >
          <span className="shrink-0 text-accent-ink">
            <Icon name="spark" className="size-[18px]" strokeWidth={0} />
          </span>

          <label htmlFor="ai-ask" className="sr-only">
            {t("ai.label")}
          </label>
          <input
            id="ai-ask"
            type="text"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder={t("ai.placeholder")}
            autoComplete="off"
            className="min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none
                       placeholder:text-ink-3"
          />

          <button
            type="submit"
            className="shrink-0 rounded-full bg-accent px-4 py-1.5 font-display text-[13.5px]
                       font-semibold text-on-accent"
          >
            {t("ai.ask")}
          </button>
        </form>

        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {PROMPTS.map((key) => {
            const text = t(key);
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setValue(text);
                  setShowNote(true);
                }}
                className="rounded-full border border-white/30 bg-white/10 px-2.5 py-1 text-xs
                           text-white/90 backdrop-blur-sm hover:border-white/70 hover:bg-white/20"
              >
                {text}
              </button>
            );
          })}
        </div>

        {showNote ? (
          <p className="mt-2.5 flex items-center gap-1.5 text-xs text-white/90">
            <Icon name="clock" className="size-3.5" strokeWidth={2} />
            {t("ai.notConnected")}
          </p>
        ) : null}
      </div>
    </div>
  );
}
