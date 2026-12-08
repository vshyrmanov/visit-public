import type { ClientExtra } from "@/lib/clientExtraFields";

export type RegistryPerson = {
  row: number;
  lastName: string;
  firstName: string;
  middleName: string | null;
  birthDate: string;
  eid: string | null;
  phone: string | null;
  extra: ClientExtra;
};

export type SkipReason = "lastName" | "firstName" | "birthDate" | "duplicateEid";

export type DropReason = "middleName" | "eid" | "phone" | "tooLong";

export type RegistryIssue =
  | { row: number; kind: "skipped"; reason: SkipReason }
  | { row: number; kind: "dropped"; reason: DropReason; field?: string };

export type RequiredColumn = "lastName" | "firstName" | "birthDate";

export type ParseResult =
  | { ok: true; people: RegistryPerson[]; issues: RegistryIssue[] }
  | { ok: false; error: "empty" }
  | { ok: false; error: "columns"; missing: RequiredColumn[] };

export type RegistryMeta = {
  fileName: string;
  importedAt: string;
  ownerId: string;
};
