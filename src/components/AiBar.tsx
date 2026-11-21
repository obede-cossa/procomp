"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";
import { t } from "@/lib/i18n";

const prompts = ["ai.promptToner", "ai.promptBudget", "ai.promptSpeaker", "ai.promptDifference"] as const;

export function AiBar() {
  const [value, setValue] = useState("");
  const [submitted, setSubmitted] = useState(false);

  return <div className="bf-ai" id="assistente">
    <form onSubmit={event => { event.preventDefault(); setSubmitted(true); }}>
      <label htmlFor="ai-ask" className="inline-flex shrink-0 items-center gap-2 font-display text-sm font-bold">
        <Icon name="spark" className="size-5 text-lime-300" />{t("ai.title")}
      </label>
      <input id="ai-ask" type="text" required value={value} onChange={e => { setValue(e.target.value); setSubmitted(false); }}
        placeholder="Que toner serve na minha HP?" className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-slate-400" />
      <button type="submit" aria-label={t("ai.ask")} className="grid size-8 shrink-0 place-items-center rounded-full bg-lime-300 text-black"><Icon name="arrow" className="size-4" /></button>
    </form>
    <div className="bf-prompts">{prompts.map(key => <button type="button" key={key} onClick={() => { setValue(t(key)); setSubmitted(true); }}>{t(key)}</button>)}</div>
    {submitted && <p role="status" className="pt-2 text-sm text-white/85">O assistente ainda está indisponível. Podes pesquisar por nome ou referência no catálogo.</p>}
  </div>;
}
