import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { createUser, getUser, updateUser } from "@/api/users";
import { isApiError } from "@/api/http";
import { ASSIGNABLE_ROLES, type ManagedUser } from "@/api/types";
import { useAsync } from "@/hooks/useAsync";
import { useT } from "@/i18n/useT";
import { apiErrorKey } from "@/i18n/apiErrors";
import type { TKey } from "@/i18n/dictionaries";
import { ChevronLeftIcon } from "@/components/Icons";
import type { UsersFlash } from "@/pages/admin/UsersPage";
import {
  EMPTY_VALUES,
  errorsFromServer,
  isAssignableRole,
  toCreateInput,
  toUpdateInput,
  validate,
  valuesFromUser,
  type UserFormErrors,
  type UserFormField,
  type UserFormMode,
  type UserFormValues,
} from "@/pages/admin/userForm";

export function UserFormPage() {
  const { id } = useParams();
  const mode: UserFormMode = id ? "edit" : "create";
  const t = useT();

  const loaded = useAsync<ManagedUser | null>(
    (signal) => (id ? getUser(id, signal) : Promise.resolve(null)),
    [id],
  );

  return (
    <>
      <Link to="/admin/users" className="back-link">
        <ChevronLeftIcon size={16} />
        {t("nav.users")}
      </Link>

      <div className="page-head">
        <h1 className="page-title">
          {t(mode === "create" ? "users.form.createTitle" : "users.form.editTitle")}
        </h1>
        <p className="page-sub">
          {t(mode === "create" ? "users.form.createSub" : "users.form.editSub")}
        </p>
      </div>

      {loaded.status === "loading" && (
        <div className="panel panel-center">
          <div className="boot-dot" aria-hidden="true" />
        </div>
      )}

      {loaded.status === "error" && (
        <div className="panel empty">
          <h2 className="empty-title">
            {isApiError(loaded.error, "USER_NOT_FOUND")
              ? t("users.form.notFound")
              : t(apiErrorKey(loaded.error, "errors.loadFailed"))}
          </h2>
          {!isApiError(loaded.error, "USER_NOT_FOUND") && (
            <button type="button" className="btn btn-quiet" onClick={loaded.reload}>
              {t("common.retry")}
            </button>
          )}
        </div>
      )}

      {}
      {loaded.status === "success" && (
        <UserForm key={loaded.data?.id ?? "new"} mode={mode} original={loaded.data} />
      )}
    </>
  );
}

type FormProps = {
  mode: UserFormMode;
  original: ManagedUser | null;
};

function UserForm({ mode, original }: FormProps) {
  const t = useT();
  const navigate = useNavigate();

  const [values, setValues] = useState<UserFormValues>(() =>
    original ? valuesFromUser(original) : EMPTY_VALUES,
  );
  const [errors, setErrors] = useState<UserFormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<TKey | null>(null);

  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (submitted) setErrors(validate(values, mode));
  }, [values, submitted, mode]);

  function setField<F extends UserFormField>(field: F, value: UserFormValues[F]) {
    setValues((prev) => ({ ...prev, [field]: value }));
    setFormError(null);
  }

  const changes = original ? toUpdateInput(values, original) : null;
  const hasChanges = mode === "create" || (changes !== null && Object.keys(changes).length > 0);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    setSubmitted(true);
    const found = validate(values, mode);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      const first = Object.keys(found)[0];
      if (first) document.getElementById(`user-${first}`)?.focus();
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      let flash: UsersFlash;
      if (mode === "create") {
        await createUser(toCreateInput(values));
        flash = "created";
      } else {
        await updateUser(original!.id, changes!);
        flash = "updated";
      }
      navigate("/admin/users", { state: { flash } });
    } catch (err) {
      setSubmitting(false);

      if (isApiError(err, "LOGIN_TAKEN") || isApiError(err, "VALIDATION_ERROR")) {
        const fromServer = errorsFromServer(err.details, err.code);
        setErrors(fromServer);
        const first = Object.keys(fromServer)[0];
        if (first) document.getElementById(`user-${first}`)?.focus();
        else setFormError("errors.unknown");
        return;
      }
      if (isApiError(err, "USER_NOT_FOUND")) {
        setFormError("users.form.notFound");
        return;
      }
      setFormError(apiErrorKey(err));
    }
  }

  function fieldProps(field: UserFormField) {
    const error = errors[field];
    return {
      id: `user-${field}`,
      className: "input",
      disabled: submitting,
      "aria-invalid": error ? true : undefined,
      "aria-describedby": `user-${field}-note`,
    } as const;
  }

  function note(field: UserFormField, hint?: TKey) {
    const error = errors[field];
    if (!error && !hint) return null;
    return (
      <p id={`user-${field}-note`} className={error ? "field-error" : "field-hint"}>
        {t(error ?? hint!)}
      </p>
    );
  }

  return (
    <form className="panel form" onSubmit={handleSubmit} noValidate>
      <div className="form-grid">
        <div className="field field-wide">
          <label className="field-label" htmlFor="user-fullName">
            {t("users.form.fullName")}
          </label>
          <input
            {...fieldProps("fullName")}
            type="text"
            value={values.fullName}
            autoComplete="off"
            onChange={(event) => setField("fullName", event.target.value)}
          />
          {note("fullName")}
        </div>

        <div className="field">
          <label className="field-label" htmlFor="user-position">
            {t("users.form.position")}
          </label>
          <input
            {...fieldProps("position")}
            type="text"
            value={values.position}
            autoComplete="off"
            onChange={(event) => setField("position", event.target.value)}
          />
          {note("position")}
        </div>

        <div className="field">
          <label className="field-label" htmlFor="user-role">
            {t("users.form.role")}
          </label>
          <select
            {...fieldProps("role")}
            className="input select"
            value={values.role}
            onChange={(event) => {
              const value = event.target.value;
              setField("role", isAssignableRole(value) ? value : "");
            }}
          >
            <option value="" disabled>
              {t("users.form.rolePlaceholder")}
            </option>
            {ASSIGNABLE_ROLES.map((role) => (
              <option key={role} value={role}>
                {t(`role.${role}`)}
              </option>
            ))}
          </select>
          {note("role")}
        </div>

        <div className="field">
          <label className="field-label" htmlFor="user-login">
            {t("users.form.login")}
          </label>
          <input
            {...fieldProps("login")}
            type="text"
            value={values.login}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            onChange={(event) => setField("login", event.target.value)}
          />
          {note("login", "users.form.loginHint")}
        </div>

        <div className="field">
          <label className="field-label" htmlFor="user-password">
            {t(mode === "create" ? "users.form.password" : "users.form.newPassword")}
          </label>
          <input
            {...fieldProps("password")}
            type="password"
            value={values.password}
            autoComplete="new-password"
            onChange={(event) => setField("password", event.target.value)}
          />
          {note(
            "password",
            mode === "create" ? "users.form.passwordHint" : "users.form.newPasswordHint",
          )}
        </div>
      </div>

      {formError && (
        <p className="form-error" role="alert">
          {t(formError)}
        </p>
      )}

      <div className="form-actions">
        <Link to="/admin/users" className="btn btn-quiet">
          {t("common.cancel")}
        </Link>
        <button type="submit" className="btn" disabled={submitting || !hasChanges}>
          {mode === "create"
            ? t(submitting ? "users.form.creating" : "users.form.create")
            : t(submitting ? "common.saving" : "common.save")}
        </button>
      </div>
    </form>
  );
}
