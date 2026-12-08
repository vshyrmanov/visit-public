import type { ReactNode } from "react";
import type { Person } from "@/api/types";
import { useT } from "@/i18n/useT";
import { formatDate } from "@/lib/dates";
import { formatPhone } from "@/lib/phone";

type Props = {
  person: Person & { fullName?: string };
  tone?: "default" | "hint";
  children?: ReactNode;
};

export function ClientCard({ person, tone = "default", children }: Props) {
  const t = useT();
  const fullName =
    person.fullName ?? [person.lastName, person.firstName, person.middleName].filter(Boolean).join(" ");

  return (
    <div className="client-card" data-tone={tone}>
      <div className="client-card-main">
        <div className="client-card-name">{fullName}</div>
        <div className="client-card-meta">
          <span>
            {t("visits.f.birthDate")}: {formatDate(person.birthDate)}
          </span>
          {person.eid && (
            <span>
              {t("visits.f.eid")}: {person.eid}
            </span>
          )}
          {person.phone && <span>{formatPhone(person.phone)}</span>}
        </div>
      </div>
      {children && <div className="client-card-actions">{children}</div>}
    </div>
  );
}
