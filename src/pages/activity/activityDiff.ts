import type { Activity, ActivitySnapshot } from "@/api/types";
import { CLIENT_EXTRA_FIELDS, CLIENT_EXTRA_KEYS } from "@/lib/clientExtraFields";
import type { TKey } from "@/i18n/dictionaries";
import type { TVars } from "@/i18n/useT";
import { formatDate } from "@/lib/dates";
import { formatPhone } from "@/lib/phone";

type Field = keyof ActivitySnapshot;
type Translate = (key: TKey, vars?: TVars) => string;

const FIELD_ORDER: Field[] = [
  "lastName",
  "firstName",
  "middleName",
  "birthDate",
  "eid",
  "phone",
  ...CLIENT_EXTRA_KEYS,
  "visitDate",
  "purposes",
  "receiveDate",
  "status",
  "notes",
];

const FIELD_LABELS = {
  lastName: "visits.f.lastName",
  firstName: "visits.f.firstName",
  middleName: "visits.f.middleName",
  birthDate: "visits.f.birthDate",
  eid: "visits.f.eid",
  phone: "visits.f.phone",
  visitDate: "visits.f.visitDate",
  purposes: "visits.f.purposes",
  receiveDate: "visits.f.receiveDate",
  status: "visits.f.status",
  notes: "visits.f.notes",
  ...Object.fromEntries(CLIENT_EXTRA_FIELDS.map((f) => [f.key, f.label])),
} as Record<Field, TKey>;

export type DiffRow = {
  field: Field;
  label: string;
  before: string;
  after: string;
};

function formatValue(field: Field, snapshot: ActivitySnapshot | null, t: Translate): string {
  if (!snapshot) return "";
  switch (field) {
    case "birthDate":
    case "visitDate":
    case "receiveDate":
      return formatDate(snapshot[field]);
    case "phone":
      return formatPhone(snapshot.phone ?? null);
    case "status":
      return snapshot.status ? t(`status.${snapshot.status}`) : "";
    case "purposes":
      return (snapshot.purposes ?? []).map((p) => p.name).join(", ");
    default:
      return snapshot[field] ?? "";
  }
}

export function diffRows(activity: Activity, t: Translate): DiffRow[] {
  const fields =
    activity.action === "update"
      ?
        FIELD_ORDER.filter((f) => activity.changes.includes(f))
      : FIELD_ORDER;

  return fields
    .map((field) => ({
      field,
      label: t(FIELD_LABELS[field]),
      before: formatValue(field, activity.before, t),
      after: formatValue(field, activity.after, t),
    }))
    .filter((row) => activity.action === "update" || row.before !== "" || row.after !== "");
}
