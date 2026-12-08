import type { TKey } from "@/i18n/dictionaries";

export const CLIENT_EXTRA_FIELDS = [
  { key: "rank", label: "clients.f.rank", headers: ["в/звання", "звання", "військове звання"], maxLength: 60 },
  { key: "vos", label: "clients.f.vos", headers: ["вос"], maxLength: 20 },
  { key: "address", label: "clients.f.address", headers: ["адреса", "адреса проживання"], maxLength: 200 },
] as const satisfies readonly { key: string; label: TKey; headers: readonly string[]; maxLength: number }[];

export type ClientExtraKey = (typeof CLIENT_EXTRA_FIELDS)[number]["key"];

export type ClientExtra = Record<ClientExtraKey, string | null>;

export const CLIENT_EXTRA_KEYS: readonly ClientExtraKey[] = CLIENT_EXTRA_FIELDS.map((f) => f.key);

export function isClientExtraKey(value: string): value is ClientExtraKey {
  return (CLIENT_EXTRA_KEYS as readonly string[]).includes(value);
}

export function extraField(key: ClientExtraKey) {
  return CLIENT_EXTRA_FIELDS.find((f) => f.key === key)!;
}

export function emptyClientExtra(): ClientExtra {
  return Object.fromEntries(CLIENT_EXTRA_KEYS.map((key) => [key, null])) as ClientExtra;
}
