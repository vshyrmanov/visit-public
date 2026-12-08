import type { NewClientInput, Visit, VisitFields, VisitInput, VisitStatus, VisitUpdateInput } from "@/api/types";
import type { TKey } from "@/i18n/dictionaries";
import { todayIso } from "@/lib/dates";
import { DEFAULT_COUNTRY, fromE164, toE164, type CountryCode } from "@/lib/phone";
import {
  CLIENT_EXTRA_FIELDS,
  CLIENT_EXTRA_KEYS,
  isClientExtraKey,
  type ClientExtra,
  type ClientExtraKey,
} from "@/lib/clientExtraFields";
import type { RegistryPerson } from "@/lib/registry/types";
import {
  checkBirthDate,
  checkDate,
  checkEid,
  checkName,
  checkPhone,
  collapse,
  orNull,
} from "@/lib/person";

export type VisitFormValues = {
  lastName: string;
  firstName: string;
  middleName: string;
  birthDate: string;
  eid: string;
  phoneCountry: CountryCode;
  phoneNational: string;
  visitDate: string;
  purposes: string[];
  receiveDate: string;
  status: VisitStatus;
  notes: string;
  extra: Record<ClientExtraKey, string>;
};

export type VisitFormField =
  | "lastName"
  | "firstName"
  | "middleName"
  | "birthDate"
  | "eid"
  | "phone"
  | "visitDate"
  | "purposes"
  | "receiveDate"
  | "status"
  | "notes"
  | ClientExtraKey;

export type VisitFormErrors = Partial<Record<VisitFormField, TKey>>;

export function emptyValues(): VisitFormValues {
  return {
    lastName: "",
    firstName: "",
    middleName: "",
    birthDate: "",
    eid: "",
    phoneCountry: DEFAULT_COUNTRY,
    phoneNational: "",
    visitDate: todayIso(),
    purposes: [],
    receiveDate: "",
    status: "in_progress",
    notes: "",
    extra: Object.fromEntries(CLIENT_EXTRA_KEYS.map((key) => [key, ""])) as Record<ClientExtraKey, string>,
  };
}

export function valuesFromRegistry(person: RegistryPerson): VisitFormValues {
  const phone = fromE164(person.phone);
  const empty = emptyValues();
  return {
    ...empty,
    lastName: person.lastName,
    firstName: person.firstName,
    middleName: person.middleName ?? "",
    birthDate: person.birthDate,
    eid: person.eid ?? "",
    phoneCountry: phone.country,
    phoneNational: phone.national,
    extra: Object.fromEntries(
      CLIENT_EXTRA_KEYS.map((key) => [key, person.extra[key] ?? ""]),
    ) as Record<ClientExtraKey, string>,
  };
}

export function valuesFromVisit(visit: Visit): VisitFormValues {
  return {
    ...emptyValues(),
    visitDate: visit.visitDate,
    purposes: visit.purposes.map((p) => p.id),
    receiveDate: visit.receiveDate ?? "",
    status: visit.status,
    notes: visit.notes ?? "",
  };
}

export function validate(values: VisitFormValues, withPerson: boolean): VisitFormErrors {
  const errors: VisitFormErrors = {};
  const set = (field: VisitFormField, key: TKey | undefined) => {
    if (key) errors[field] = key;
  };

  if (withPerson) {
    set("lastName", checkName(values.lastName, true));
    set("firstName", checkName(values.firstName, true));
    set("middleName", checkName(values.middleName, false));
    set("birthDate", checkBirthDate(values.birthDate));
    set("eid", checkEid(values.eid));
    set("phone", checkPhone(values.phoneNational, values.phoneCountry));
    for (const field of CLIENT_EXTRA_FIELDS) {
      if (collapse(values.extra[field.key]).length > field.maxLength) errors[field.key] = "visits.err.tooLong";
    }
  }

  set("visitDate", checkDate(values.visitDate, true));
  if (values.purposes.length === 0) errors.purposes = "visits.err.purposes";

  set("receiveDate", checkDate(values.receiveDate, false));
  if (!errors.receiveDate && !errors.visitDate && values.receiveDate && values.receiveDate < values.visitDate) {
    errors.receiveDate = "visits.err.receiveBeforeVisit";
  }

  if (values.notes.trim().length > 1000) errors.notes = "visits.err.notesLength";

  return errors;
}

function visitFields(values: VisitFormValues): VisitFields {
  return {
    visitDate: values.visitDate,
    purposes: values.purposes,
    receiveDate: orNull(values.receiveDate),
    status: values.status,
    notes: orNull(values.notes.trim()),
  };
}

export function personFromValues(values: VisitFormValues): NewClientInput {
  const extra = Object.fromEntries(
    CLIENT_EXTRA_KEYS.map((key) => [key, orNull(collapse(values.extra[key]))]),
  ) as ClientExtra;
  return {
    ...extra,
    lastName: collapse(values.lastName),
    firstName: collapse(values.firstName),
    middleName: orNull(collapse(values.middleName)),
    birthDate: values.birthDate,
    eid: orNull(values.eid),
    phone: toE164(values.phoneNational, values.phoneCountry),
  };
}

export function toCreateInput(values: VisitFormValues, clientId: string | null): VisitInput {
  return clientId
    ? { ...visitFields(values), clientId }
    : { ...visitFields(values), client: personFromValues(values) };
}

export function toUpdateInput(values: VisitFormValues, original: Visit): VisitUpdateInput {
  const next = visitFields(values);
  const changes: VisitUpdateInput = {};

  const sameSet = (a: string[], b: string[]) =>
    a.length === b.length && [...a].sort().join(",") === [...b].sort().join(",");

  if (next.visitDate !== original.visitDate) changes.visitDate = next.visitDate;
  if (!sameSet(next.purposes, original.purposes.map((p) => p.id))) changes.purposes = next.purposes;
  if (next.receiveDate !== original.receiveDate) changes.receiveDate = next.receiveDate;
  if (next.status !== original.status) changes.status = next.status;
  if (next.notes !== original.notes) changes.notes = next.notes;

  return changes;
}

export function errorsFromServer(details: unknown): VisitFormErrors {
  const errors: VisitFormErrors = {};
  if (!Array.isArray(details)) return errors;

  const known: VisitFormField[] = [
    "lastName",
    "firstName",
    "middleName",
    "birthDate",
    "eid",
    "phone",
    "visitDate",
    "purposes",
    "receiveDate",
    "status",
    "notes",
  ];

  for (const item of details as { field?: unknown }[]) {
    if (typeof item?.field !== "string") continue;
    const parts = item.field.split(".");
    const field = parts[0] === "client" ? parts[1] : parts[0];
    if (field && ((known as string[]).includes(field) || isClientExtraKey(field))) {
      errors[field as VisitFormField] =
        field === "receiveDate" ? "visits.err.receiveBeforeVisit" : "visits.err.invalid";
    }
  }
  return errors;
}
