import type { Lang } from "@/i18n/dictionaries";

export function toIso(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function fromIso(iso: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;
  const [, y, m, d] = match.map(Number) as [number, number, number, number];
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d ? date : null;
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = fromIso(iso);
  if (!date) return "";
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}`;
}

export function parseDisplayDate(text: string): string | null {
  const match = /^(\d{2})[./-](\d{2})[./-](\d{4})$/.exec(text.trim());
  if (!match) return null;
  const [, d, m, y] = match;
  const iso = `${y}-${m}-${d}`;
  return fromIso(iso) ? iso : null;
}

export function maskDateInput(text: string): string {
  const digits = text.replace(/\D/g, "").slice(0, 8);
  const parts = [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4, 8)].filter(Boolean);
  return parts.join(".");
}

export function todayIso(): string {
  return toIso(new Date());
}

export function formatDayHeading(iso: string, lang: Lang): string {
  const date = fromIso(iso);
  if (!date) return iso;
  return new Intl.DateTimeFormat(lang === "uk" ? "uk-UA" : "en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function formatDateTime(isoDateTime: string, lang: Lang, withSeconds = false): string {
  const date = new Date(isoDateTime);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(lang === "uk" ? "uk-UA" : "en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    ...(withSeconds && { second: "2-digit" }),
  }).format(date);
}
