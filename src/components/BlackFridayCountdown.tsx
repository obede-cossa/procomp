"use client";

import { useEffect, useState } from "react";

const BLACK_FRIDAY = Date.parse("2026-11-27T00:00:00+02:00");

export function BlackFridayCountdown() {
  const [seconds, setSeconds] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => {
      const left = Math.max(0, Math.ceil((BLACK_FRIDAY - Date.now()) / 1000));
      setSeconds(left);
      if (left === 0) window.clearInterval(interval);
    };
    const interval = window.setInterval(tick, 1000);
    tick();
    return () => window.clearInterval(interval);
  }, []);

  if (!seconds) return null;
  const values = [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24,
    Math.floor(seconds / 60) % 60, seconds % 60];
  return <div className="bf-timer" role="timer" aria-live="off" aria-label="Contagem até à Black Friday">
    <span>Até à Black Friday</span>
    <div>{values.map((n, i) => <b key={i}>{String(n).padStart(2, "0")}<small>{["d", "h", "m", "s"][i]}</small></b>)}</div>
  </div>;
}
