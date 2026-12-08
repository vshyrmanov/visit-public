import type { ClientLookupKey } from "@/api/types";
import { collapse } from "@/lib/person";
import type { RegistryPerson } from "@/lib/registry/types";

const lower = (value: string) => collapse(value).toLocaleLowerCase("uk");

function nameKey(p: { lastName: string; firstName: string; birthDate: string }): string {
  return `${lower(p.lastName)}|${lower(p.firstName)}|${p.birthDate}`;
}

export type RegistryIndex = {
  byEid: Map<string, RegistryPerson>;
  byName: Map<string, RegistryPerson[]>;
  byRow: Map<number, RegistryPerson>;
  haystack: string[];
};

const indexCache = new WeakMap<readonly RegistryPerson[], RegistryIndex>();

export function getRegistryIndex(people: readonly RegistryPerson[]): RegistryIndex {
  const cached = indexCache.get(people);
  if (cached) return cached;

  const index: RegistryIndex = { byEid: new Map(), byName: new Map(), byRow: new Map(), haystack: [] };
  for (const person of people) {
    if (person.eid) index.byEid.set(person.eid, person);
    const key = nameKey(person);
    const list = index.byName.get(key);
    if (list) list.push(person);
    else index.byName.set(key, [person]);
    index.byRow.set(person.row, person);
    index.haystack.push(lower([person.lastName, person.firstName, person.middleName ?? ""].join(" ")));
  }
  indexCache.set(people, index);
  return index;
}

export function searchRegistry(
  people: readonly RegistryPerson[],
  query: string,
  limit: number,
): { items: RegistryPerson[]; total: number } {
  const words = lower(query).split(" ").filter(Boolean);
  if (words.length === 0) return { items: [], total: 0 };

  const { haystack } = getRegistryIndex(people);
  const items: RegistryPerson[] = [];
  let total = 0;
  people.forEach((person, i) => {
    const text = haystack[i] ?? "";
    if (!words.every((word) => text.includes(word))) return;
    total += 1;
    if (items.length < limit) items.push(person);
  });
  return { items, total };
}

type PersonLike = { lastName: string; firstName: string; birthDate: string; eid: string | null };

export function findRegistryPerson(client: PersonLike, index: RegistryIndex): RegistryPerson | null {
  if (client.eid) {
    const byEid = index.byEid.get(client.eid);
    if (byEid) return byEid;
  }
  const candidates = index.byName.get(nameKey(client)) ?? [];
  return candidates.find((p) => !p.eid || !client.eid || p.eid === client.eid) ?? null;
}

export function toLookupKey(person: RegistryPerson): ClientLookupKey {
  return { eid: person.eid, lastName: person.lastName, firstName: person.firstName, birthDate: person.birthDate };
}

export function registryValue(person: RegistryPerson, field: string): string | null {
  switch (field) {
    case "middleName":
      return person.middleName;
    case "eid":
      return person.eid;
    case "phone":
      return person.phone;
    default:
      return field in person.extra ? (person.extra as Record<string, string | null>)[field] ?? null : null;
  }
}
