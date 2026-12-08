import type { TKey } from "@/i18n/dictionaries";
import { fromIso, todayIso } from "@/lib/dates";
import { toE164, type CountryCode } from "@/lib/phone";

const NAME_PATTERN = /^\p{L}[\p{L}'’ʼ\- ]*$/u;

export function collapse(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

export function checkName(value: string, required: boolean): TKey | undefined {
  const v = collapse(value);
  if (!v) return required ? "visits.err.required" : undefined;
  if (v.length > 60) return "visits.err.nameLength";
  if (!NAME_PATTERN.test(v)) return "visits.err.namePattern";
  return undefined;
}

export function checkDate(value: string, required: boolean): TKey | undefined {
  if (!value) return required ? "visits.err.required" : undefined;
  if (!fromIso(value)) return "visits.err.dateInvalid";
  return undefined;
}

export function checkBirthDate(value: string): TKey | undefined {
  const basic = checkDate(value, true);
  if (basic) return basic;
  if (value > todayIso()) return "visits.err.birthFuture";
  if (value < "1900-01-01") return "visits.err.dateInvalid";
  return undefined;
}

export function checkEid(value: string): TKey | undefined {
  return value && !/^\d{10}$/.test(value) ? "visits.err.eid" : undefined;
}

export function checkPhone(national: string, country: CountryCode): TKey | undefined {
  return national.trim() && !toE164(national, country) ? "visits.err.phone" : undefined;
}

export function orNull(value: string): string | null {
  return value.trim() ? value : null;
}
