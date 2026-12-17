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

const dateTimeFormatter = new Intl.DateTimeFormat("pl-PL", {
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

/** Server sends UTC ISO strings, the browser shows local (Polish) time. */
export function formatTime(isoDate: string): string {
  return timeFormatter.format(new Date(isoDate));
}

/** Time only for today, date and time for older entries. */
export function formatDateTime(isoDate: string): string {
  const date = new Date(isoDate);
  const isToday = date.toDateString() === new Date().toDateString();
  return isToday ? timeFormatter.format(date) : dateTimeFormatter.format(date);
}
