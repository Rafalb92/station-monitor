import { decimalsOf } from "@station-monitor/shared";

export function formatValue(value: number, step: number): string {
  const digits = decimalsOf(step);

  return new Intl.NumberFormat("pl-PL", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

const timeFormatter = new Intl.DateTimeFormat("pl-PL", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

/** Server sends UTC ISO strings, the browser shows local (Polish) time. */
export function formatTime(isoDate: string): string {
  return timeFormatter.format(new Date(isoDate));
}
