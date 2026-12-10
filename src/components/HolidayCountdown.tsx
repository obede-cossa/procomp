"use client";

import { useEffect, useState } from "react";

import { holidayCountdown } from "@/lib/holiday";

export function HolidayCountdown() {
  const [countdown, setCountdown] = useState<ReturnType<typeof holidayCountdown> | null>(null);
  useEffect(() => {
    const tick = () => {
      const next = holidayCountdown(Date.now());
      setCountdown(next);
      if (next.seconds === 0) window.clearInterval(interval);
    };
    const interval = window.setInterval(tick, 1000);
    tick();
    return () => window.clearInterval(interval);
  }, []);

  if (!countdown) return null;
  if (!countdown.seconds) return <strong className="text-amber-200">Feliz 2027!</strong>;
  const { label, seconds } = countdown;
  const values = [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24,
    Math.floor(seconds / 60) % 60, seconds % 60];
  return <div className="bf-timer" role="timer" aria-live="off" aria-label={label}>
    <span>{label}</span>
    <div>{values.map((n, i) => <b key={i}>{String(n).padStart(2, "0")}<small>{["d", "h", "m", "s"][i]}</small></b>)}</div>
  </div>;
}
