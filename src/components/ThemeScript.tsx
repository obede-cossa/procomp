"use client";

import { useServerInsertedHTML } from "next/navigation";

/**
 * The no-flash theme script, injected into the server stream instead of
 * rendered as a React element.
 *
 * Why it moved out of the layout's <head>: React 19 logs a console error for
 * any <script> rendered inside a component — "Scripts inside React components
 * are never executed when rendering on the client". For this script the warning
 * is a false positive (the tag arrives in the SSR HTML and does run), but it
 * fires on every page load in dev, and an error that is always there is an
 * error nobody reads.
 *
 * `useServerInsertedHTML` runs only during server rendering and Next flushes
 * what it returns into <head>, ahead of any body content — the same mechanism
 * every CSS-in-JS library uses to avoid a flash of unstyled content. On the
 * client the hook is a no-op, so React never sees a script element and never
 * warns. The behaviour is identical: still inline, still parser-blocking,
 * still before the first paint. No extra request.
 *
 * What it does is deliberately tiny: read one key, put the choice on <html>,
 * swallow anything that throws. The media query in globals.css already handles
 * a visitor who never chose — this exists purely for the ones who overrode it.
 */

const INIT =
  "(function(){try{var t=localStorage.getItem('pc-theme');" +
  "if(t==='dark'||t==='light'){document.documentElement.setAttribute('data-theme',t);}" +
  "}catch(e){}})();";

export function ThemeScript() {
  useServerInsertedHTML(() => <script dangerouslySetInnerHTML={{ __html: INIT }} />);
  return null;
}