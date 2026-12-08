import { useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { Link, Outlet, useMatch, useNavigate, useParams } from "react-router";
import { isApiError } from "@/api/http";
import type { Client, Person, Visit } from "@/api/types";
import { useClient, useUpdateClient } from "@/queries/clients";
import { useVisits } from "@/queries/visits";
import { useAuth } from "@/store/authStore";
import { useSettings } from "@/store/settingsStore";
import { useT } from "@/i18n/useT";
import { apiErrorKey } from "@/i18n/apiErrors";
import type { TKey } from "@/i18n/dictionaries";
import { useFlash } from "@/hooks/useFlash";
import { canWriteVisits } from "@/lib/permissions";
import { formatDate, formatDateTime, todayIso } from "@/lib/dates";
import { formatPhone, fromE164, toE164 } from "@/lib/phone";
import { checkBirthDate, checkEid, checkName, checkPhone, collapse, orNull } from "@/lib/person";
import { DateField } from "@/components/DateField";
import { PhoneField, type PhoneValue } from "@/components/PhoneField";
import { Pagination } from "@/components/Pagination";
import { StatusBadge } from "@/components/StatusBadge";
import { StatusSelect } from "@/components/StatusSelect";
import { VisitDeleteDialog } from "@/components/VisitDeleteDialog";
import { CheckIcon, ChevronLeftIcon, CloseIcon, PencilIcon, PlusIcon } from "@/components/Icons";
import { useRegistry } from "@/store/registryStore";
import { findRegistryPerson, getRegistryIndex, registryValue } from "@/lib/registry/match";
import type { RegistryPerson } from "@/lib/registry/types";
import { clientsListPath } from "@/pages/clients/clientsSearch";
import { CLIENT_EXTRA_FIELDS, CLIENT_EXTRA_KEYS, extraField, isClientExtraKey, type ClientExtraKey } from "@/lib/clientExtraFields";
import type { VisitsOutletContext } from "@/pages/visits/VisitDrawer";

type ClientFlash = "visitCreated" | "visitDeleted" | "visitUpdated";

const FLASH_KEYS: Record<ClientFlash, TKey> = {
  visitCreated: "clients.flash.visitCreated",
  visitDeleted: "visits.flash.deleted",
  visitUpdated: "visits.flash.updated",
};

const VISITS_PAGE_SIZE = 10;

export function ClientPage() {
  const { id } = useParams();
  const t = useT();
  const client = useClient(id);

  return (
    <>
      <Link to={clientsListPath()} className="back-link">
        <ChevronLeftIcon size={16} />
        {t("nav.clients")}
      </Link>

      {client.isPending && (
        <div className="panel panel-center">
          <div className="boot-dot" aria-hidden="true" />
        </div>
      )}

      {client.isError && (
        <div className="panel empty">
          <h2 className="empty-title">
            {isApiError(client.error, "CLIENT_NOT_FOUND")
              ? t("clients.notFound")
              : t(apiErrorKey(client.error, "errors.loadFailed"))}
          </h2>
        </div>
      )}

      {client.isSuccess && <ClientProfile client={client.data} />}
    </>
  );
}

function ClientProfile({ client }: { client: Client }) {
  const t = useT();
  const lang = useSettings((s) => s.lang);
  const canWrite = canWriteVisits(useAuth((s) => s.user?.role));
  const [flash, setFlash] = useFlash<ClientFlash>();
  const people = useRegistry((s) => s.people);
  const registryPerson = people.length > 0 ? findRegistryPerson(client, getRegistryIndex(people)) : null;

  return (
    <>
      <div className="page-head page-head-row">
        <div>
          <h1 className="page-title">{client.fullName}</h1>
          <p className="page-sub">{t("clients.since", { date: formatDateTime(client.createdAt, lang) })}</p>
        </div>
        {canWrite && (
          <Link to={`/visits/new?clientId=${client.id}`} className="btn">
            <PlusIcon size={17} />
            {t("clients.createVisit")}
          </Link>
        )}
      </div>

      {flash && (
        <p className="flash" role="status">
          {t(FLASH_KEYS[flash])}
        </p>
      )}

      <section className="panel section section-wide" aria-labelledby="client-info">
        <div className="section-head">
          <h2 id="client-info" className="section-title">
            {t("clients.info")}
          </h2>
          {canWrite && <p className="section-sub">{t("clients.infoHint")}</p>}
        </div>
        <PersonFields client={client} canWrite={canWrite} registry={registryPerson} />
      </section>

      <ClientVisits clientId={client.id} canWrite={canWrite} onFlash={setFlash} />
    </>
  );
}

type FieldKey = keyof Person | ClientExtraKey;

type Draft = { text: string; phone: PhoneValue };

const FIELD_LABELS = {
  lastName: "visits.f.lastName",
  firstName: "visits.f.firstName",
  middleName: "visits.f.middleName",
  birthDate: "visits.f.birthDate",
  eid: "visits.f.eid",
  phone: "visits.f.phone",
  ...Object.fromEntries(CLIENT_EXTRA_FIELDS.map((f) => [f.key, f.label])),
} as Record<FieldKey, TKey>;

const FIELD_ORDER: FieldKey[] = ["lastName", "firstName", "middleName", "birthDate", "eid", "phone", ...CLIENT_EXTRA_KEYS];

function format(field: FieldKey, value: string | null): string {
  if (!value) return "";
  if (field === "birthDate") return formatDate(value);
  if (field === "phone") return formatPhone(value);
  return value;
}

function validateDraft(field: FieldKey, draft: Draft): TKey | undefined {
  switch (field) {
    case "lastName":
    case "firstName":
      return checkName(draft.text, true);
    case "middleName":
      return checkName(draft.text, false);
    case "birthDate":
      return checkBirthDate(draft.text);
    case "eid":
      return checkEid(draft.text);
    case "phone":
      return checkPhone(draft.phone.national, draft.phone.country);
    default:
      return collapse(draft.text).length > extraField(field).maxLength ? "visits.err.tooLong" : undefined;
  }
}

function draftValue(field: FieldKey, draft: Draft): string | null {
  switch (field) {
    case "lastName":
    case "firstName":
      return collapse(draft.text);
    case "middleName":
      return orNull(collapse(draft.text));
    case "birthDate":
      return draft.text;
    case "eid":
      return orNull(draft.text);
    case "phone":
      return toE164(draft.phone.national, draft.phone.country);
    default:
      return orNull(collapse(draft.text));
  }
}

type PersonFieldsProps = { client: Client; canWrite: boolean; registry: RegistryPerson | null };

function PersonFields({ client, canWrite, registry }: PersonFieldsProps) {
  const [editing, setEditing] = useState<FieldKey | null>(null);

  return (
    <dl className="field-rows">
      {FIELD_ORDER.map((field) => (
        <PersonFieldRow
          key={field}
          client={client}
          field={field}
          canWrite={canWrite}
          registry={registry}
          editing={editing === field}
          onEdit={() => setEditing(field)}
          onDone={() => setEditing(null)}
        />
      ))}
    </dl>
  );
}

type RowProps = {
  client: Client;
  field: FieldKey;
  registry: RegistryPerson | null;
  canWrite: boolean;
  editing: boolean;
  onEdit: () => void;
  onDone: () => void;
};

function PersonFieldRow({ client, field, canWrite, registry, editing, onEdit, onDone }: RowProps) {
  const t = useT();
  const update = useUpdateClient();
  const [draft, setDraft] = useState<Draft>({ text: "", phone: fromE164(null) });
  const [error, setError] = useState<ReactNode>(null);

  const label = t(FIELD_LABELS[field]);
  const own = client[field] ?? null;
  const fromRegistry = !own && registry ? registryValue(registry, field) : null;
  const value = format(field, own ?? fromRegistry);
  const inputId = `client-${field}`;

  function startEdit() {
    const start = own ?? fromRegistry;
    setDraft({
      text: field === "phone" ? "" : (start ?? ""),
      phone: fromE164(field === "phone" ? start : client.phone),
    });
    setError(null);
    onEdit();
  }

  async function save() {
    const invalid = validateDraft(field, draft);
    if (invalid) {
      setError(t(invalid));
      return;
    }
    const next = draftValue(field, draft);
    if (next === (client[field] ?? null)) {
      onDone();
      return;
    }
    try {
      await update.mutateAsync({ id: client.id, input: { [field]: next } });
      onDone();
    } catch (err) {
      if (isApiError(err, "CLIENT_EID_EXISTS")) {
        const owner = (err.details as { client?: Client } | undefined)?.client;
        setError(
          owner ? (
            <>
              {t("clients.err.eidTakenBy")}{" "}
              <Link to={`/clients/${owner.id}`} className="detail-link">
                {owner.fullName}
              </Link>
            </>
          ) : (
            t("clients.err.eidTaken")
          ),
        );
        return;
      }
      setError(t(isApiError(err, "VALIDATION_ERROR") ? "visits.err.invalid" : apiErrorKey(err)));
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      void save();
    }
    if (event.key === "Escape") onDone();
  }

  const editor = (() => {
    const common = {
      id: inputId,
      disabled: update.isPending,
      invalid: Boolean(error),
      describedBy: `${inputId}-error`,
    };
    switch (field) {
      case "birthDate":
        return (
          <DateField
            {...common}
            value={draft.text}
            min="1900-01-01"
            max={todayIso()}
            onChange={(v) => setDraft((d) => ({ ...d, text: v }))}
          />
        );
      case "phone":
        return <PhoneField {...common} value={draft.phone} onChange={(v) => setDraft((d) => ({ ...d, phone: v }))} />;
      default:
        return (
          <input
            id={inputId}
            className="input"
            type="text"
            value={draft.text}
            disabled={update.isPending}
            aria-invalid={error ? true : undefined}
            aria-describedby={`${inputId}-error`}
            inputMode={field === "eid" ? "numeric" : undefined}
            maxLength={field === "eid" ? 10 : isClientExtraKey(field) ? extraField(field).maxLength : 60}
            autoComplete="off"
            autoFocus
            onChange={(e) =>
              setDraft((d) => ({
                ...d,
                text: field === "eid" ? e.target.value.replace(/\D/g, "").slice(0, 10) : e.target.value,
              }))
            }
          />
        );
    }
  })();

  return (
    <div className="field-row" data-editing={editing || undefined}>
      <dt>{editing ? <label htmlFor={inputId}>{label}</label> : label}</dt>
      <dd>
        {editing ? (
          <div className="field-row-edit" onKeyDown={handleKeyDown}>
            <div className="field-row-input">
              {editor}
              {error && (
                <p id={`${inputId}-error`} className="field-error" role="alert">
                  {error}
                </p>
              )}
            </div>
            <div className="row-actions">
              <button
                type="button"
                className="icon-btn"
                title={t("common.save")}
                aria-label={t("common.save")}
                disabled={update.isPending}
                onClick={() => void save()}
              >
                <CheckIcon size={17} />
              </button>
              <button
                type="button"
                className="icon-btn"
                title={t("common.cancel")}
                aria-label={t("common.cancel")}
                disabled={update.isPending}
                onClick={onDone}
              >
                <CloseIcon size={17} />
              </button>
            </div>
          </div>
        ) : (
          <div className="field-row-view">
            <span className={field === "eid" ? "detail-mono" : undefined}>
              {value || <span className="detail-empty">—</span>}
            </span>
            {fromRegistry && (
              <span className="badge" title={t("clients.fromRegistryHint")}>
                {t("clients.fromRegistry")}
              </span>
            )}
            {canWrite && (
              <button
                type="button"
                className="icon-btn field-row-edit-btn"
                title={t("common.edit")}
                aria-label={`${t("common.edit")}: ${label}`}
                onClick={startEdit}
              >
                <PencilIcon size={15} />
              </button>
            )}
          </div>
        )}
      </dd>
    </div>
  );
}

type VisitsProps = {
  clientId: string;
  canWrite: boolean;
  onFlash: (flash: ClientFlash) => void;
};

function ClientVisits({ clientId, canWrite, onFlash }: VisitsProps) {
  const t = useT();
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [toDelete, setToDelete] = useState<Visit | null>(null);

  const visits = useVisits({
    page,
    limit: VISITS_PAGE_SIZE,
    q: "",
    sort: "visitDate",
    order: "desc",
    clientId,
  });
  const data = visits.data;

  const activeId = useMatch("/clients/:id/visits/:visitId")?.params.visitId;
  const basePath = `/clients/${clientId}`;

  function handleRowClick(event: MouseEvent<HTMLTableRowElement>, visitId: string) {
    if ((event.target as HTMLElement).closest("a, button, select, label")) return;
    navigate(`${basePath}/visits/${visitId}`);
  }

  return (
    <section className="panel client-visits" aria-labelledby="client-visits-title">
      <div className="section-head section-head-padded">
        <h2 id="client-visits-title" className="section-title">
          {t("clients.visits")}
          {data && <span className="section-count">{data.total}</span>}
        </h2>
      </div>

      {visits.isPending && (
        <div className="panel-center">
          <div className="boot-dot" aria-hidden="true" />
        </div>
      )}

      {visits.isError && !data && (
        <div className="empty">
          <h3 className="empty-title">{t(apiErrorKey(visits.error, "errors.loadFailed"))}</h3>
        </div>
      )}

      {data && data.total === 0 && <p className="table-empty">{t("clients.visitsEmpty")}</p>}

      {data && data.items.length > 0 && (
        <>
          <div className="table-wrap" data-stale={visits.isPlaceholderData || undefined}>
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">{t("visits.col.visitDate")}</th>
                  <th scope="col">{t("visits.f.purposes")}</th>
                  <th scope="col">{t("visits.col.receiveDate")}</th>
                  <th scope="col">{t("visits.col.status")}</th>
                  <th scope="col" className="col-author">
                    {t("visits.col.author")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((visit) => (
                  <tr
                    key={visit.id}
                    className="row-clickable"
                    data-active={visit.id === activeId || undefined}
                    onClick={(e) => handleRowClick(e, visit.id)}
                  >
                    <td className="cell-nowrap">
                      <Link to={`${basePath}/visits/${visit.id}`} className="cell-main row-link">
                        {formatDate(visit.visitDate)}
                      </Link>
                    </td>
                    <td>{visit.purposes.map((p) => p.name).join(", ")}</td>
                    <td className="cell-nowrap">{formatDate(visit.receiveDate) || "—"}</td>
                    <td>
                      {canWrite ? (
                        <StatusSelect
                          key={visit.status}
                          visitId={visit.id}
                          status={visit.status}
                          label={`${t("visits.col.status")}: ${formatDate(visit.visitDate)}`}
                          onError={() => undefined}
                        />
                      ) : (
                        <StatusBadge status={visit.status} />
                      )}
                    </td>
                    <td className="col-author">{visit.createdBy?.fullName || visit.createdBy?.login || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {data.totalPages > 1 && (
            <Pagination
              page={data.page}
              totalPages={data.totalPages}
              total={data.total}
              limit={data.limit}
              disabled={visits.isPlaceholderData}
              onChange={setPage}
            />
          )}
        </>
      )}

      {}
      <Outlet
        context={
          {
            requestDelete: setToDelete,
            closePath: basePath,
            showClientLink: false,
          } satisfies VisitsOutletContext
        }
      />

      <VisitDeleteDialog
        visit={toDelete}
        onClose={() => setToDelete(null)}
        onDeleted={(visit) => {
          onFlash("visitDeleted");
          if (activeId === visit.id) navigate(basePath, { replace: true });
        }}
      />
    </section>
  );
}
