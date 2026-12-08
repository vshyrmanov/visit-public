import { useMemo } from "react";
import { Link, Navigate, useParams } from "react-router";
import { useClientLookup } from "@/queries/clients";
import { useAuth } from "@/store/authStore";
import { useRegistry } from "@/store/registryStore";
import { useT } from "@/i18n/useT";
import type { TKey } from "@/i18n/dictionaries";
import { canWriteVisits } from "@/lib/permissions";
import { formatDate } from "@/lib/dates";
import { formatPhone } from "@/lib/phone";
import { CLIENT_EXTRA_FIELDS } from "@/lib/clientExtraFields";
import { getRegistryIndex, toLookupKey } from "@/lib/registry/match";
import type { RegistryPerson } from "@/lib/registry/types";
import { ChevronLeftIcon, PlusIcon } from "@/components/Icons";
import { clientsListPath } from "@/pages/clients/clientsSearch";

export function RegistryPersonPage() {
  const { row } = useParams();
  const t = useT();
  const hydrated = useRegistry((s) => s.hydrated);
  const people = useRegistry((s) => s.people);
  const person = getRegistryIndex(people).byRow.get(Number(row)) ?? null;

  return (
    <>
      <Link to={clientsListPath()} className="back-link">
        <ChevronLeftIcon size={16} />
        {t("nav.clients")}
      </Link>

      {}
      {!hydrated && (
        <div className="panel panel-center">
          <div className="boot-dot" aria-hidden="true" />
        </div>
      )}

      {hydrated && !person && (
        <div className="panel empty">
          <h2 className="empty-title">{t("registry.notFound")}</h2>
        </div>
      )}

      {}
      {person && <RegistryProfile key={person.row} person={person} />}
    </>
  );
}

function RegistryProfile({ person }: { person: RegistryPerson }) {
  const t = useT();
  const canWrite = canWriteVisits(useAuth((s) => s.user?.role));

  const keys = useMemo(() => [toLookupKey(person)], [person]);
  const lookup = useClientLookup(keys);
  const client = lookup.isPlaceholderData ? null : (lookup.data?.[0] ?? null);

  if (client) return <Navigate to={`/clients/${client.id}`} replace />;

  if (lookup.isPending) {
    return (
      <div className="panel panel-center">
        <div className="boot-dot" aria-hidden="true" />
      </div>
    );
  }

  const fullName = [person.lastName, person.firstName, person.middleName].filter(Boolean).join(" ");

  const fields: { label: TKey; value: string; mono?: boolean }[] = [
    { label: "visits.f.lastName", value: person.lastName },
    { label: "visits.f.firstName", value: person.firstName },
    { label: "visits.f.middleName", value: person.middleName ?? "" },
    { label: "visits.f.birthDate", value: formatDate(person.birthDate) },
    { label: "visits.f.eid", value: person.eid ?? "", mono: true },
    { label: "visits.f.phone", value: formatPhone(person.phone) },
    ...CLIENT_EXTRA_FIELDS.map((f) => ({ label: f.label, value: person.extra[f.key] ?? "" })),
  ];

  return (
    <>
      <div className="page-head page-head-row">
        <div>
          <h1 className="page-title">
            {fullName} <span className="badge">{t("clients.fromRegistry")}</span>
          </h1>
          <p className="page-sub">{t("registry.profile.sub", { row: person.row })}</p>
        </div>
        {canWrite && (
          <Link to={`/visits/new?registryRow=${person.row}`} className="btn">
            <PlusIcon size={17} />
            {t("clients.createVisit")}
          </Link>
        )}
      </div>

      {}
      {lookup.isError && (
        <p className="form-error" role="alert">
          {t("registry.profile.lookupFailed")}
        </p>
      )}

      <section className="panel section section-wide" aria-labelledby="registry-info">
        <div className="section-head">
          <h2 id="registry-info" className="section-title">
            {t("clients.info")}
          </h2>
          <p className="section-sub">{t("registry.profile.hint")}</p>
        </div>
        <dl className="field-rows">
          {fields.map((field) => (
            <div key={field.label} className="field-row">
              <dt>{t(field.label)}</dt>
              <dd>
                <div className="field-row-view">
                  <span className={field.mono ? "detail-mono" : undefined}>
                    {field.value || <span className="detail-empty">—</span>}
                  </span>
                </div>
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}
