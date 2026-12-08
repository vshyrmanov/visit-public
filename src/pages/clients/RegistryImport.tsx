import { useRef, useState, type ChangeEvent } from "react";
import { useAuth } from "@/store/authStore";
import { useRegistry } from "@/store/registryStore";
import { useSettings } from "@/store/settingsStore";
import { useT } from "@/i18n/useT";
import type { TKey } from "@/i18n/dictionaries";
import { formatDateTime } from "@/lib/dates";
import { extraField, isClientExtraKey } from "@/lib/clientExtraFields";
import { readRegistryFile } from "@/lib/registry/read";
import type { RegistryIssue, RegistryPerson, RequiredColumn } from "@/lib/registry/types";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { UploadIcon } from "@/components/Icons";

const ISSUES_SHOWN = 30;

const COLUMN_LABELS: Record<RequiredColumn, TKey> = {
  lastName: "visits.f.lastName",
  firstName: "visits.f.firstName",
  birthDate: "visits.f.birthDate",
};

type Preview = { fileName: string; people: RegistryPerson[]; issues: RegistryIssue[] };

export function RegistryImport() {
  const t = useT();
  const lang = useSettings((s) => s.lang);
  const userId = useAuth((s) => s.user?.id);
  const meta = useRegistry((s) => s.meta);
  const total = useRegistry((s) => s.people.length);
  const hydrated = useRegistry((s) => s.hydrated);
  const replace = useRegistry((s) => s.replace);

  const inputRef = useRef<HTMLInputElement>(null);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setError(null);
    setReading(true);
    try {
      const result = await readRegistryFile(file);
      if (!result.ok) {
        setError(
          result.error === "columns"
            ? t("registry.err.columns", { columns: result.missing.map((c) => t(COLUMN_LABELS[c])).join(", ") })
            : t("registry.err.empty"),
        );
        return;
      }
      if (result.people.length === 0) {
        setError(t("registry.err.noPeople"));
        return;
      }
      setPreview({ fileName: file.name, people: result.people, issues: result.issues });
    } catch {
      setError(t("registry.err.read"));
    } finally {
      setReading(false);
    }
  }

  function confirm() {
    if (!preview || !userId) return;
    replace({ fileName: preview.fileName, importedAt: new Date().toISOString(), ownerId: userId }, preview.people);
    setPreview(null);
  }

  function issueText(issue: RegistryIssue): string {
    const reason =
      issue.kind === "skipped"
        ? t(`registry.skip.${issue.reason}`)
        : issue.reason === "tooLong" && issue.field && isClientExtraKey(issue.field)
          ? t("registry.drop.tooLong", { field: t(extraField(issue.field).label) })
          : t(`registry.drop.${issue.reason}`);
    return t("registry.issue", { row: issue.row, reason });
  }

  const skipped = preview ? new Set(preview.issues.filter((i) => i.kind === "skipped").map((i) => i.row)).size : 0;
  const dropped = preview ? new Set(preview.issues.filter((i) => i.kind === "dropped").map((i) => i.row)).size : 0;

  return (
    <div className="registry-bar">
      <p className="registry-status">
        {meta
          ? t("registry.status", { file: meta.fileName, count: total, date: formatDateTime(meta.importedAt, lang) })
          : t("clients.search.noRegistry")}
      </p>

      <input
        ref={inputRef}
        type="file"
        className="visually-hidden"
        accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => void handleFile(event)}
      />
      <button
        type="button"
        className="btn btn-quiet btn-compact"
        disabled={reading || !hydrated}
        onClick={() => inputRef.current?.click()}
      >
        <UploadIcon size={15} />
        {t(reading ? "registry.reading" : meta ? "registry.reupload" : "registry.upload")}
      </button>

      {error && (
        <p className="form-error registry-error" role="alert">
          {error}
        </p>
      )}

      <ConfirmDialog
        open={preview !== null}
        title={t("registry.preview.title")}
        confirmLabel={t("registry.preview.confirm")}
        cancelLabel={t("common.cancel")}
        onConfirm={confirm}
        onCancel={() => setPreview(null)}
      >
        {preview && (
          <>
            <p>{t("registry.preview.file", { file: preview.fileName })}</p>
            <p>
              <strong>{t("registry.preview.count", { count: preview.people.length })}</strong>
            </p>
            {skipped > 0 && <p>{t("registry.preview.skipped", { count: skipped })}</p>}
            {dropped > 0 && <p>{t("registry.preview.dropped", { count: dropped })}</p>}

            {preview.issues.length > 0 && (
              <details className="registry-issues">
                <summary>{t("registry.preview.details")}</summary>
                <ul>
                  {preview.issues.slice(0, ISSUES_SHOWN).map((issue, i) => (
                    <li key={i}>{issueText(issue)}</li>
                  ))}
                </ul>
                {preview.issues.length > ISSUES_SHOWN && (
                  <p>{t("registry.preview.more", { count: preview.issues.length - ISSUES_SHOWN })}</p>
                )}
              </details>
            )}

            {meta && <p>{t("registry.preview.replaces", { count: total })}</p>}
            <p className="field-hint">{t("registry.preview.privacy")}</p>
          </>
        )}
      </ConfirmDialog>
    </div>
  );
}
