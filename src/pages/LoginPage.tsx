import { useState, type FormEvent } from "react";
import { useAuth } from "@/store/authStore";
import { useT } from "@/i18n/useT";
import type { TKey } from "@/i18n/dictionaries";
import { isApiError } from "@/api/http";
import { LangSwitch } from "@/components/LangSwitch";
import { ThemeSwitch } from "@/components/ThemeSwitch";

function loginErrorKey(err: unknown): TKey {
  if (isApiError(err, "INVALID_CREDENTIALS")) return "login.error";
  if (isApiError(err, "VALIDATION_ERROR")) return "login.error";
  if (isApiError(err, "TOO_MANY_ATTEMPTS")) return "login.tooMany";
  if (isApiError(err, "NETWORK_ERROR")) return "errors.network";
  return "errors.unknown";
}

export function LoginPage() {
  const signIn = useAuth((s) => s.signIn);
  const t = useT();

  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [errorKey, setErrorKey] = useState<TKey | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    setPending(true);
    setErrorKey(null);
    try {
      await signIn(login.trim(), password);
    } catch (err) {
      setErrorKey(loginErrorKey(err));
      setPending(false);
    }
  }

  function clearError() {
    if (errorKey) setErrorKey(null);
  }

  const canSubmit = login.trim() !== "" && password !== "" && !pending;
  const credentialsInvalid = errorKey === "login.error";

  return (
    <div className="login-screen">
      <div className="login-bar">
        <LangSwitch />
        <ThemeSwitch />
      </div>

      <div className="login-body">
        <div className="login-card">
          <div className="login-mark" aria-hidden="true">
            {t("app.mark")}
          </div>
          <h1 className="login-title">{t("login.title")}</h1>
          <p className="login-sub">{t("login.sub")}</p>

          <form className="login-form" onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label className="field-label" htmlFor="login">
                {t("login.login")}
              </label>
              <input
                id="login"
                className="input"
                type="text"
                value={login}
                disabled={pending}
                autoComplete="username"
                autoCapitalize="off"
                spellCheck={false}
                placeholder={t("login.loginPlaceholder")}
                aria-invalid={credentialsInvalid}
                onChange={(event) => {
                  setLogin(event.target.value);
                  clearError();
                }}
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="password">
                {t("login.password")}
              </label>
              <input
                id="password"
                className="input"
                type="password"
                value={password}
                disabled={pending}
                autoComplete="current-password"
                placeholder={t("login.passwordPlaceholder")}
                aria-invalid={credentialsInvalid}
                onChange={(event) => {
                  setPassword(event.target.value);
                  clearError();
                }}
              />
            </div>

            {}
            <p className="login-error" role="alert">
              {errorKey ? t(errorKey) : ""}
            </p>

            <button type="submit" className="btn btn-block" disabled={!canSubmit}>
              {pending ? t("login.submitting") : t("login.submit")}
            </button>
          </form>

          {}
          {import.meta.env.DEV && (
            <p className="login-hint">
              {t("login.hint")} <code>superadmin / superadmin</code>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
