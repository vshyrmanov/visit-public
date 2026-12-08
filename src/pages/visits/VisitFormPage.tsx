import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import { isApiError } from "@/api/http";
import { VISIT_STATUSES, type Client, type Visit } from "@/api/types";
import { useCreateVisit, useUpdateVisit, useVisit } from "@/queries/visits";
import { useClient, useClientMatch } from "@/queries/clients";
import { usePurposes } from "@/queries/purposes";
import { useT } from "@/i18n/useT";
import { apiErrorKey } from "@/i18n/apiErrors";
import type { TKey } from "@/i18n/dictionaries";
import { fromIso, todayIso } from "@/lib/dates";
import { collapse } from "@/lib/person";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { DateField } from "@/components/DateField";
import { PhoneField } from "@/components/PhoneField";
import { MultiSelect, type MultiSelectOption } from "@/components/MultiSelect";
import { ClientCard } from "@/components/ClientCard";
import { useRegistry } from "@/store/registryStore";
import { getRegistryIndex } from "@/lib/registry/match";
import type { RegistryPerson } from "@/lib/registry/types";
import { CLIENT_EXTRA_FIELDS, CLIENT_EXTRA_KEYS } from "@/lib/clientExtraFields";
import { clientsListPath } from "@/pages/clients/clientsSearch";
import { ChevronLeftIcon } from "@/components/Icons";
import type { VisitsFlash } from "@/pages/visits/VisitsPage";
import {
  emptyValues,
  errorsFromServer,
  toCreateInput,
  toUpdateInput,
  validate,
  valuesFromRegistry,
  valuesFromVisit,
  type VisitFormErrors,
  type VisitFormField,
  type VisitFormValues,
} from "@/pages/visits/visitForm";

const PERSON_FIELDS = ["lastName", "firstName", "middleName", "birthDate", "eid", "phone", ...CLIENT_EXTRA_KEYS] as const;

export function VisitFormPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const t = useT();

  const isEdit = Boolean(id);
  const clientIdParam = isEdit ? undefined : (searchParams.get("clientId") ?? undefined);
  const registryRowParam = isEdit || clientIdParam ? null : searchParams.get("registryRow");

  const visit = useVisit(id);
  const presetClient = useClient(clientIdParam);

  const registryHydrated = useRegistry((s) => s.hydrated);
  const registryPeople = useRegistry((s) => s.people);
  const presetPerson: RegistryPerson | null = registryRowParam
    ? (getRegistryIndex(registryPeople).byRow.get(Number(registryRowParam)) ?? null)
    : null;
  const registryMissing = Boolean(registryRowParam) && registryHydrated && !presetPerson;

  const backTo = clientIdParam ? `/clients/${clientIdParam}` : registryRowParam ? clientsListPath() : "/visits";
  const backLabel = clientIdParam ? t("clients.profile") : registryRowParam ? t("nav.clients") : t("nav.visits");

  const loading =
    (isEdit && visit.isPending) ||
    (Boolean(clientIdParam) && presetClient.isPending) ||
    (Boolean(registryRowParam) && !registryHydrated);
  const loadError = isEdit ? visit.error : presetClient.error;

  return (
    <>
      <Link to={backTo} className="back-link">
        <ChevronLeftIcon size={16} />
        {backLabel}
      </Link>

      <div className="page-head">
        <h1 className="page-title">{t(isEdit ? "visits.form.editTitle" : "visits.form.createTitle")}</h1>
      </div>

      {loading && (
        <div className="panel panel-center">
          <div className="boot-dot" aria-hidden="true" />
        </div>
      )}

      {!loading && registryMissing && (
        <div className="panel empty">
          <h2 className="empty-title">{t("registry.notFound")}</h2>
        </div>
      )}

      {!loading && loadError && (
        <div className="panel empty">
          <h2 className="empty-title">
            {isApiError(loadError, "VISIT_NOT_FOUND")
              ? t("visits.form.notFound")
              : isApiError(loadError, "CLIENT_NOT_FOUND")
                ? t("clients.notFound")
                : t(apiErrorKey(loadError, "errors.loadFailed"))}
          </h2>
        </div>
      )}

      {}
      {!isEdit && !loading && !loadError && !registryMissing && (
        <VisitForm
          key={clientIdParam ?? (registryRowParam ? `registry-${registryRowParam}` : "new")}
          original={null}
          presetClient={presetClient.data ?? null}
          presetPerson={presetPerson}
        />
      )}
      {isEdit && visit.isSuccess && (
        <VisitForm key={visit.data.id} original={visit.data} presetClient={null} presetPerson={null} />
      )}
    </>
  );
}

type FormProps = {
  original: Visit | null;
  presetClient: Client | null;
  presetPerson: RegistryPerson | null;
};

function VisitForm({ original, presetClient, presetPerson }: FormProps) {
  const t = useT();
  const navigate = useNavigate();
  const purposes = usePurposes();
  const createVisit = useCreateVisit();
  const updateVisit = useUpdateVisit();

  const [values, setValues] = useState<VisitFormValues>(() =>
    original ? valuesFromVisit(original) : presetPerson ? valuesFromRegistry(presetPerson) : emptyValues(),
  );
  const [errors, setErrors] = useState<VisitFormErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState<TKey | null>(null);

  const [selectedClient, setSelectedClient] = useState<Client | null>(presetClient);
  const [dismissed, setDismissed] = useState<Set<string>>(() => new Set());
  const [eidOwner, setEidOwner] = useState<Client | null>(null);

  const isEdit = original !== null;
  const withPerson = !isEdit && !selectedClient;
  const pending = createVisit.isPending || updateVisit.isPending;

  useEffect(() => {
    if (submitted) setErrors(validate(values, withPerson));
  }, [values, submitted, withPerson]);

  function set<K extends keyof VisitFormValues>(field: K, value: VisitFormValues[K]) {
    setValues((prev) => ({ ...prev, [field]: value }));
    setFormError(null);
  }

  const rawMatch = useMemo(
    () => ({
      eid: values.eid.length === 10 ? values.eid : undefined,
      lastName: collapse(values.lastName) || undefined,
      firstName: collapse(values.firstName) || undefined,
      birthDate: fromIso(values.birthDate) ? values.birthDate : undefined,
    }),
    [values.eid, values.lastName, values.firstName, values.birthDate],
  );
  const matchParams = useDebouncedValue(rawMatch, 400);
  const canMatch =
    withPerson &&
    Boolean(matchParams.eid || (matchParams.lastName && matchParams.firstName && matchParams.birthDate));
  const matches = useClientMatch(matchParams, canMatch);
  const suggestions = canMatch ? (matches.data ?? []).filter((c) => !dismissed.has(c.id)) : [];

  function pickClient(client: Client) {
    setSelectedClient(client);
    setEidOwner(null);
    setErrors((prev) => {
      const next = { ...prev };
      for (const f of PERSON_FIELDS) delete next[f];
      return next;
    });
  }

  function dismissSuggestions() {
    setDismissed((prev) => new Set([...prev, ...suggestions.map((c) => c.id)]));
  }

  function chooseAnotherClient() {
    if (selectedClient) setDismissed((prev) => new Set([...prev, selectedClient.id]));
    setSelectedClient(null);
  }

  const purposeOptions = useMemo<MultiSelectOption[]>(() => {
    const active = (purposes.data ?? []).map((p) => ({ id: p.id, label: p.name }));
    const activeIds = new Set(active.map((o) => o.id));
    const archived = (original?.purposes ?? [])
      .filter((p) => !activeIds.has(p.id))
      .map((p) => ({ id: p.id, label: `${p.name} (${t("visits.form.archived")})`, disabled: true }));
    return [...active, ...archived];
  }, [purposes.data, original, t]);

  const changes = original ? toUpdateInput(values, original) : null;
  const hasChanges = !original || (changes !== null && Object.keys(changes).length > 0);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    setSubmitted(true);
    const found = validate(values, withPerson);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      focusField(Object.keys(found)[0] as VisitFormField);
      return;
    }

    setFormError(null);
    try {
      if (original) {
        await updateVisit.mutateAsync({ id: original.id, input: changes! });
        navigate(`/visits/${original.id}`, { state: { flash: "updated" satisfies VisitsFlash } });
      } else {
        await createVisit.mutateAsync(toCreateInput(values, selectedClient?.id ?? null));
        if (presetClient && selectedClient?.id === presetClient.id) {
          navigate(`/clients/${presetClient.id}`, { state: { flash: "visitCreated" } });
        } else {
          navigate("/visits", { state: { flash: "created" satisfies VisitsFlash } });
        }
      }
    } catch (err) {
      if (isApiError(err, "CLIENT_EID_EXISTS")) {
        const owner = (err.details as { client?: Client } | undefined)?.client ?? null;
        setEidOwner(owner);
        setErrors((prev) => ({ ...prev, eid: "clients.err.eidTaken" }));
        focusField("eid");
        return;
      }
      if (isApiError(err, "VALIDATION_ERROR") || isApiError(err, "INVALID_PURPOSE")) {
        const fromServer = errorsFromServer(err.details);
        if (isApiError(err, "INVALID_PURPOSE")) fromServer.purposes = "visits.err.purposeGone";
        setErrors(fromServer);
        const first = Object.keys(fromServer)[0] as VisitFormField | undefined;
        if (first) focusField(first);
        else setFormError("errors.unknown");
        return;
      }
      if (isApiError(err, "VISIT_NOT_FOUND")) {
        setFormError("visits.form.notFound");
        return;
      }
      if (isApiError(err, "CLIENT_NOT_FOUND")) {
        setSelectedClient(null);
        setFormError("clients.notFound");
        return;
      }
      setFormError(apiErrorKey(err));
    }
  }

  const a11y = (field: VisitFormField) => ({
    id: `visit-${field}`,
    invalid: Boolean(errors[field]),
    describedBy: `visit-${field}-note`,
    disabled: pending,
  });

  const today = todayIso();
  const cancelTo = original
    ? `/visits/${original.id}`
    : presetClient
      ? `/clients/${presetClient.id}`
      : presetPerson
        ? clientsListPath()
        : "/visits";

  return (
    <form className="panel form form-wide" onSubmit={handleSubmit} noValidate>
      {}
      <fieldset className="form-section">
        <legend className="form-section-title">{t("visits.form.person")}</legend>

        {}
        {original && (
          <ClientCard person={original}>
            {original.clientId && (
              <Link to={`/clients/${original.clientId}`} className="btn btn-quiet btn-compact">
                {t("clients.editInProfile")}
              </Link>
            )}
          </ClientCard>
        )}

        {}
        {!isEdit && selectedClient && (
          <ClientCard person={selectedClient}>
            <button
              type="button"
              className="btn btn-quiet btn-compact"
              onClick={chooseAnotherClient}
              disabled={pending}
            >
              {t("clients.chooseAnother")}
            </button>
          </ClientCard>
        )}

        {}
        {withPerson && (
          <>
            <div className="form-grid form-grid-3">
              <Field label={t("visits.f.lastName")} field="lastName" errors={errors}>
                <input
                  {...inputProps(a11y("lastName"))}
                  value={values.lastName}
                  autoComplete="off"
                  onChange={(e) => set("lastName", e.target.value)}
                />
              </Field>
              <Field label={t("visits.f.firstName")} field="firstName" errors={errors}>
                <input
                  {...inputProps(a11y("firstName"))}
                  value={values.firstName}
                  autoComplete="off"
                  onChange={(e) => set("firstName", e.target.value)}
                />
              </Field>
              <Field label={t("visits.f.middleName")} field="middleName" errors={errors} optional>
                <input
                  {...inputProps(a11y("middleName"))}
                  value={values.middleName}
                  autoComplete="off"
                  onChange={(e) => set("middleName", e.target.value)}
                />
              </Field>

              <Field label={t("visits.f.birthDate")} field="birthDate" errors={errors}>
                <DateField
                  {...a11y("birthDate")}
                  value={values.birthDate}
                  min="1900-01-01"
                  max={today}
                  onChange={(v) => set("birthDate", v)}
                />
              </Field>
              <Field label={t("visits.f.eid")} field="eid" errors={errors} optional hint="visits.hint.eid">
                <input
                  {...inputProps(a11y("eid"))}
                  value={values.eid}
                  inputMode="numeric"
                  maxLength={10}
                  autoComplete="off"
                  onChange={(e) => {
                    set("eid", e.target.value.replace(/\D/g, "").slice(0, 10));
                    setEidOwner(null);
                  }}
                />
              </Field>
              <Field label={t("visits.f.phone")} field="phone" errors={errors} optional>
                <PhoneField
                  {...a11y("phone")}
                  value={{ country: values.phoneCountry, national: values.phoneNational }}
                  onChange={(v) => {
                    set("phoneCountry", v.country);
                    set("phoneNational", v.national);
                  }}
                />
              </Field>
            </div>

            {}
            <p className="form-subtitle">{t("clients.extra")}</p>
            <div className="form-grid form-grid-3">
              {CLIENT_EXTRA_FIELDS.map((extra) => (
                <Field
                  key={extra.key}
                  label={t(extra.label)}
                  field={extra.key}
                  errors={errors}
                  optional
                  wide={extra.maxLength > 60}
                >
                  <input
                    {...inputProps(a11y(extra.key))}
                    value={values.extra[extra.key]}
                    maxLength={extra.maxLength}
                    autoComplete="off"
                    onChange={(e) =>
                      setValues((prev) => ({ ...prev, extra: { ...prev.extra, [extra.key]: e.target.value } }))
                    }
                  />
                </Field>
              ))}
            </div>

            {}
            {eidOwner && (
              <div className="match" role="status">
                <p className="match-title">{t("clients.match.eidTaken")}</p>
                <ClientCard person={eidOwner} tone="hint">
                  <button type="button" className="btn btn-compact" onClick={() => pickClient(eidOwner)}>
                    {t("clients.match.use")}
                  </button>
                </ClientCard>
              </div>
            )}

            {}
            {!eidOwner && suggestions.length > 0 && (
              <div className="match" role="status">
                <p className="match-title">
                  {t(suggestions.length === 1 ? "clients.match.found" : "clients.match.foundMany")}
                </p>
                {suggestions.map((client) => (
                  <ClientCard key={client.id} person={client} tone="hint">
                    <button type="button" className="btn btn-compact" onClick={() => pickClient(client)}>
                      {t("clients.match.use")}
                    </button>
                  </ClientCard>
                ))}
                <button
                  type="button"
                  className="btn btn-quiet btn-compact match-dismiss"
                  onClick={dismissSuggestions}
                >
                  {t(suggestions.length === 1 ? "clients.match.notThis" : "clients.match.notThese")}
                </button>
              </div>
            )}
          </>
        )}
      </fieldset>

      {}
      <fieldset className="form-section">
        <legend className="form-section-title">{t("visits.form.visit")}</legend>

        <div className="form-grid form-grid-3">
          <Field label={t("visits.f.visitDate")} field="visitDate" errors={errors}>
            <DateField {...a11y("visitDate")} value={values.visitDate} onChange={(v) => set("visitDate", v)} />
          </Field>
          <Field
            label={t("visits.f.receiveDate")}
            field="receiveDate"
            errors={errors}
            optional
            hint="visits.hint.receiveDate"
          >
            <DateField
              {...a11y("receiveDate")}
              value={values.receiveDate}
              min={fromIso(values.visitDate) ? values.visitDate : undefined}
              onChange={(v) => set("receiveDate", v)}
            />
          </Field>
          <Field label={t("visits.f.status")} field="status" errors={errors}>
            <select
              {...inputProps(a11y("status"))}
              className="input select"
              value={values.status}
              onChange={(e) => set("status", e.target.value as VisitFormValues["status"])}
            >
              {VISIT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {t(`status.${s}`)}
                </option>
              ))}
            </select>
          </Field>

          <Field label={t("visits.f.purposes")} field="purposes" errors={errors} wide>
            {purposes.isError ? (
              <p className="field-error">{t("visits.err.purposesLoad")}</p>
            ) : purposes.isSuccess && purposeOptions.length === 0 ? (
              <p className="field-hint">{t("visits.hint.noPurposes")}</p>
            ) : (
              <MultiSelect
                {...a11y("purposes")}
                disabled={pending || purposes.isPending}
                options={purposeOptions}
                value={values.purposes}
                placeholder={t("visits.form.purposesPlaceholder")}
                onChange={(v) => set("purposes", v)}
              />
            )}
          </Field>
        </div>
      </fieldset>

      {}
      <fieldset className="form-section">
        <legend className="form-section-title">{t("visits.f.notes")}</legend>
        <Field label={t("visits.f.notes")} field="notes" errors={errors} optional hideLabel>
          <textarea
            id="visit-notes"
            className="input textarea"
            rows={4}
            maxLength={1000}
            value={values.notes}
            disabled={pending}
            aria-invalid={errors.notes ? true : undefined}
            aria-describedby="visit-notes-note"
            onChange={(e) => set("notes", e.target.value)}
          />
        </Field>
      </fieldset>

      {formError && (
        <p className="form-error" role="alert">
          {t(formError)}
        </p>
      )}

      <div className="form-actions">
        <Link to={cancelTo} className="btn btn-quiet">
          {t("common.cancel")}
        </Link>
        <button type="submit" className="btn" disabled={pending || !hasChanges}>
          {original
            ? t(pending ? "common.saving" : "common.save")
            : t(pending ? "visits.form.creating" : "visits.form.create")}
        </button>
      </div>
    </form>
  );
}

function inputProps(p: { id: string; invalid: boolean; describedBy: string; disabled: boolean }) {
  return {
    id: p.id,
    className: "input",
    disabled: p.disabled,
    "aria-invalid": p.invalid ? true : undefined,
    "aria-describedby": p.describedBy,
  } as const;
}

function focusField(field: VisitFormField) {
  document.getElementById(`visit-${field}`)?.focus();
}

type FieldProps = {
  label: string;
  field: VisitFormField;
  errors: VisitFormErrors;
  children: ReactNode;
  optional?: boolean;
  hint?: TKey;
  wide?: boolean;
  hideLabel?: boolean;
};

function Field({ label, field, errors, children, optional, hint, wide, hideLabel }: FieldProps) {
  const t = useT();
  const error = errors[field];
  return (
    <div className={wide ? "field field-wide" : "field"}>
      <label className={hideLabel ? "visually-hidden" : "field-label"} htmlFor={`visit-${field}`}>
        {label}
        {optional && <span className="field-optional"> · {t("common.optional")}</span>}
      </label>
      {children}
      <p id={`visit-${field}-note`} className={error ? "field-error" : "field-hint"}>
        {error ? t(error) : hint ? t(hint) : ""}
      </p>
    </div>
  );
}
