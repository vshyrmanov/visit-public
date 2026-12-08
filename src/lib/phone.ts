import {
  AsYouType,
  getCountries,
  getCountryCallingCode,
  parsePhoneNumberFromString,
  type CountryCode,
} from "libphonenumber-js";
import type { Lang } from "@/i18n/dictionaries";

export type { CountryCode };

export const DEFAULT_COUNTRY: CountryCode = "UA";

const PINNED: CountryCode[] = ["UA", "PL", "DE", "CZ", "MD", "RO", "SK", "HU"];

export type CountryOption = {
  code: CountryCode;
  dial: string;
  name: string;
};

export function countryOptions(lang: Lang): CountryOption[] {
  const names = new Intl.DisplayNames([lang === "uk" ? "uk" : "en"], { type: "region" });
  const collator = new Intl.Collator(lang);

  const toOption = (code: CountryCode): CountryOption => ({
    code,
    dial: `+${getCountryCallingCode(code)}`,
    name: names.of(code) ?? code,
  });

  const pinned = PINNED.map(toOption);
  const rest = getCountries()
    .filter((code) => !PINNED.includes(code))
    .map(toOption)
    .sort((a, b) => collator.compare(a.name, b.name));

  return [...pinned, ...rest];
}

export function toE164(national: string, country: CountryCode): string | null {
  const digits = national.replace(/\D/g, "");
  if (!digits) return null;
  const parsed = parsePhoneNumberFromString(digits, country);
  return parsed && parsed.isValid() ? parsed.number : null;
}

export function fromE164(e164: string | null): { country: CountryCode; national: string } {
  if (!e164) return { country: DEFAULT_COUNTRY, national: "" };
  const parsed = parsePhoneNumberFromString(e164);
  if (!parsed) return { country: DEFAULT_COUNTRY, national: "" };
  return { country: parsed.country ?? DEFAULT_COUNTRY, national: parsed.formatNational() };
}

export function formatAsYouType(national: string, country: CountryCode): string {
  return new AsYouType(country).input(national);
}

export function formatPhone(e164: string | null): string {
  if (!e164) return "";
  return parsePhoneNumberFromString(e164)?.formatInternational() ?? e164;
}

export function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return null;
  if (raw.trim().startsWith("+") || digits.length > 10) {
    const parsed = parsePhoneNumberFromString(`+${digits}`);
    return parsed && parsed.isValid() ? parsed.number : null;
  }
  return toE164(digits, DEFAULT_COUNTRY);
}
