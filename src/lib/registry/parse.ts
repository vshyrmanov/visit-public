import { CLIENT_EXTRA_FIELDS, emptyClientExtra } from "@/lib/clientExtraFields";
import { checkBirthDate, checkName, collapse } from "@/lib/person";
import { normalizePhone } from "@/lib/phone";
import type { ParseResult, RegistryIssue, RegistryPerson, RequiredColumn } from "@/lib/registry/types";

const PERSON_HEADERS = {
  lastName: ["прізвище"],
  firstName: ["імя", "ім'я"],
  middleName: ["по батькові", "по-батькові"],
  birthDate: ["дата народження", "дн", "д.н."],
  eid: ["єайді", "єід", "eid", "е-айді"],
  phone: ["номер телефону", "телефон", "тел."],
} as const;

type PersonColumn = keyof typeof PERSON_HEADERS;

const REQUIRED: RequiredColumn[] = ["lastName", "firstName", "birthDate"];

const HEADER_SCAN_ROWS = 10;

export function normalizeHeader(value: unknown): string {
  if (typeof value !== "string") return "";
  return collapse(value)
    .toLocaleLowerCase("uk")
    .replace(/['’ʼ`]/g, "")
    .replace(/[:*]+$/, "")
    .trim();
}

type ColumnMap = Partial<Record<PersonColumn, number>> & { extra: Partial<Record<string, number>> };

function mapColumns(headerRow: readonly unknown[]): ColumnMap {
  const normalized = headerRow.map(normalizeHeader);
  const indexOf = (variants: readonly string[]) => {
    const wanted = variants.map(normalizeHeader);
    const index = normalized.findIndex((h) => h !== "" && wanted.includes(h));
    return index === -1 ? undefined : index;
  };

  const map: ColumnMap = { extra: {} };
  for (const column of Object.keys(PERSON_HEADERS) as PersonColumn[]) {
    map[column] = indexOf(PERSON_HEADERS[column]);
  }
  for (const field of CLIENT_EXTRA_FIELDS) {
    map.extra[field.key] = indexOf(field.headers);
  }
  return map;
}

function cellText(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "";
  if (value instanceof Date) return "";
  return collapse(String(value));
}

export function excelSerialToIso(serial: number, date1904: boolean): string | null {
  if (!Number.isFinite(serial) || serial < 1) return null;
  let days = Math.floor(serial);
  if (date1904) days += 1462;
  if (days === 60) return null;
  const epoch = days < 60 ? Date.UTC(1899, 11, 31) : Date.UTC(1899, 11, 30);
  const date = new Date(epoch + days * 86_400_000);
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseBirthDate(value: unknown, date1904: boolean): string | null {
  if (typeof value === "number") return excelSerialToIso(value, date1904);
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    const m = String(value.getMonth() + 1).padStart(2, "0");
    const d = String(value.getDate()).padStart(2, "0");
    return `${value.getFullYear()}-${m}-${d}`;
  }
  const text = cellText(value);
  const dmy = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/.exec(text);
  if (dmy) {
    const [, d, m, y] = dmy as unknown as [string, string, string, string];
    return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }
  return /^\d{4}-\d{2}-\d{2}$/.test(text) ? text : null;
}

function parseEid(value: unknown): { eid: string | null; invalid: boolean } {
  const text = cellText(value);
  if (!text) return { eid: null, invalid: false };
  const digits = text.replace(/\D/g, "");
  return /^\d{10}$/.test(digits) ? { eid: digits, invalid: false } : { eid: null, invalid: true };
}

export function parseRegistryRows(rows: readonly (readonly unknown[])[], date1904 = false): ParseResult {
  let headerIndex = -1;
  let columns: ColumnMap = { extra: {} };
  let bestMissing: RequiredColumn[] = [...REQUIRED];

  for (let i = 0; i < Math.min(rows.length, HEADER_SCAN_ROWS); i++) {
    const map = mapColumns(rows[i] ?? []);
    const missing = REQUIRED.filter((c) => map[c] === undefined);
    if (missing.length === 0) {
      headerIndex = i;
      columns = map;
      break;
    }
    if (missing.length < bestMissing.length) bestMissing = missing;
  }

  if (rows.every((row) => row.every((cell) => cellText(cell) === ""))) return { ok: false, error: "empty" };
  if (headerIndex === -1) return { ok: false, error: "columns", missing: bestMissing };

  const people: RegistryPerson[] = [];
  const issues: RegistryIssue[] = [];
  const seenEids = new Set<string>();

  const cell = (row: readonly unknown[], index: number | undefined) =>
    index === undefined ? undefined : row[index];

  for (let i = headerIndex + 1; i < rows.length; i++) {
    const row = rows[i] ?? [];
    const rowNumber = i + 1;

    if (row.every((value) => cellText(value) === "")) continue;

    const lastName = cellText(cell(row, columns.lastName));
    const firstName = cellText(cell(row, columns.firstName));
    const birthDate = parseBirthDate(cell(row, columns.birthDate), date1904);

    if (checkName(lastName, true)) {
      issues.push({ row: rowNumber, kind: "skipped", reason: "lastName" });
      continue;
    }
    if (checkName(firstName, true)) {
      issues.push({ row: rowNumber, kind: "skipped", reason: "firstName" });
      continue;
    }
    if (!birthDate || checkBirthDate(birthDate)) {
      issues.push({ row: rowNumber, kind: "skipped", reason: "birthDate" });
      continue;
    }

    const { eid, invalid: eidInvalid } = parseEid(cell(row, columns.eid));
    if (eid && seenEids.has(eid)) {
      issues.push({ row: rowNumber, kind: "skipped", reason: "duplicateEid" });
      continue;
    }
    if (eid) seenEids.add(eid);
    if (eidInvalid) issues.push({ row: rowNumber, kind: "dropped", reason: "eid" });

    const middleText = cellText(cell(row, columns.middleName));
    const middleInvalid = Boolean(checkName(middleText, false));
    if (middleInvalid) issues.push({ row: rowNumber, kind: "dropped", reason: "middleName" });

    const phoneText = cellText(cell(row, columns.phone));
    const phone = phoneText ? normalizePhone(phoneText) : null;
    if (phoneText && !phone) issues.push({ row: rowNumber, kind: "dropped", reason: "phone" });

    const extra = emptyClientExtra();
    for (const field of CLIENT_EXTRA_FIELDS) {
      const text = cellText(cell(row, columns.extra[field.key]));
      if (!text) continue;
      if (text.length > field.maxLength) {
        issues.push({ row: rowNumber, kind: "dropped", reason: "tooLong", field: field.key });
        continue;
      }
      extra[field.key] = text;
    }

    people.push({
      row: rowNumber,
      lastName,
      firstName,
      middleName: middleText && !middleInvalid ? middleText : null,
      birthDate,
      eid,
      phone,
      extra,
    });
  }

  return { ok: true, people, issues };
}
