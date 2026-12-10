// Both celebrations begin at midnight in Maputo.
export const CHRISTMAS = Date.parse("2026-12-25T00:00:00+02:00");
export const NEW_YEAR = Date.parse("2027-01-01T00:00:00+02:00");

export function holidayCountdown(now: number) {
  const christmas = now < CHRISTMAS;
  return {
    label: christmas ? "Até ao Natal" : "Contagem regressiva para 2027",
    seconds: Math.max(0, Math.ceil(((christmas ? CHRISTMAS : NEW_YEAR) - now) / 1000)),
  };
}
