import { useState, type FormEvent, type KeyboardEvent } from "react";
import { isApiError } from "@/api/http";
import type { Purpose } from "@/api/types";
import {
  useArchivePurpose,
  useCreatePurpose,
  usePurposes,
  useRenamePurpose,
} from "@/queries/purposes";
import { useT } from "@/i18n/useT";
import { apiErrorKey } from "@/i18n/apiErrors";
import type { TKey } from "@/i18n/dictionaries";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { CheckIcon, CloseIcon, PencilIcon, PlusIcon, TrashIcon } from "@/components/Icons";

const MAX_LENGTH = 100;

function normalizeName(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function validateName(value: string): TKey | null {
  const name = normalizeName(value);
  if (!name) return "purposes.err.required";
  if (name.length > MAX_LENGTH) return "purposes.err.tooLong";
  return null;
}

function mutationErrorKey(err: unknown): TKey {
  if (isApiError(err, "PURPOSE_EXISTS")) return "purposes.err.exists";
  if (isApiError(err, "PURPOSE_NOT_FOUND")) return "purposes.err.notFound";
  if (isApiError(err, "VALIDATION_ERROR")) return "purposes.err.required";
  return apiErrorKey(err);
}

export function PurposesPage() {
  const t = useT();
  const purposes = usePurposes();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<Purpose | null>(null);

  return (
    <>
      <div className="page-head">
        <h1 className="page-title">{t("settings.title")}</h1>
        <p className="page-sub">{t("settings.sub")}</p>
      </div>

      <section className="panel section" aria-labelledby="purposes-title">
        <div className="section-head">
          <h2 id="purposes-title" className="section-title">
            {t("purposes.title")}
          </h2>
          <p className="section-sub">{t("purposes.sub")}</p>
        </div>

        <AddPurposeForm />

        {purposes.isPending && (
          <div className="panel-center">
            <div className="boot-dot" aria-hidden="true" />
          </div>
        )}

        {purposes.isError && (
          <div className="empty">
            <h3 className="empty-title">{t(apiErrorKey(purposes.error, "errors.loadFailed"))}</h3>
            <button type="button" className="btn btn-quiet" onClick={() => void purposes.refetch()}>
              {t("common.retry")}
            </button>
          </div>
        )}

        {purposes.isSuccess && purposes.data.length === 0 && (
          <p className="table-empty">{t("purposes.empty")}</p>
        )}

        {purposes.isSuccess && purposes.data.length > 0 && (
          <ul className="item-list">
            {purposes.data.map((purpose) => (
              <PurposeRow
                key={purpose.id}
                purpose={purpose}
                editing={editingId === purpose.id}
                onEdit={() => setEditingId(purpose.id)}
                onDone={() => setEditingId(null)}
                onDelete={() => setToDelete(purpose)}
              />
            ))}
          </ul>
        )}
      </section>

      <DeletePurposeDialog purpose={toDelete} onClose={() => setToDelete(null)} />
    </>
  );
}

function AddPurposeForm() {
  const t = useT();
  const create = useCreatePurpose();
  const [value, setValue] = useState("");
  const [error, setError] = useState<TKey | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const invalid = validateName(value);
    if (invalid) {
      setError(invalid);
      return;
    }

    try {
      await create.mutateAsync(normalizeName(value));
      setValue("");
      setError(null);
    } catch (err) {
      setError(mutationErrorKey(err));
    }
  }

  return (
    <form className="add-row" onSubmit={handleSubmit} noValidate>
      <label className="visually-hidden" htmlFor="purpose-new">
        {t("purposes.nameLabel")}
      </label>
      <input
        id="purpose-new"
        className="input"
        type="text"
        value={value}
        maxLength={MAX_LENGTH + 20}
        placeholder={t("purposes.newPlaceholder")}
        disabled={create.isPending}
        aria-invalid={error ? true : undefined}
        aria-describedby="purpose-new-error"
        onChange={(event) => {
          setValue(event.target.value);
          setError(null);
        }}
      />
      <button type="submit" className="btn" disabled={create.isPending || !normalizeName(value)}>
        <PlusIcon size={17} />
        {t("common.add")}
      </button>
      <p id="purpose-new-error" className="field-error add-row-error" role="alert">
        {error ? t(error) : ""}
      </p>
    </form>
  );
}

type RowProps = {
  purpose: Purpose;
  editing: boolean;
  onEdit: () => void;
  onDone: () => void;
  onDelete: () => void;
};

function PurposeRow({ purpose, editing, onEdit, onDone, onDelete }: RowProps) {
  const t = useT();
  const rename = useRenamePurpose();
  const [value, setValue] = useState(purpose.name);
  const [error, setError] = useState<TKey | null>(null);

  function startEdit() {
    setValue(purpose.name);
    setError(null);
    onEdit();
  }

  async function save() {
    const invalid = validateName(value);
    if (invalid) {
      setError(invalid);
      return;
    }
    const name = normalizeName(value);
    if (name === purpose.name) {
      onDone();
      return;
    }
    try {
      await rename.mutateAsync({ id: purpose.id, name });
      onDone();
    } catch (err) {
      setError(mutationErrorKey(err));
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      void save();
    }
    if (event.key === "Escape") onDone();
  }

  if (editing) {
    return (
      <li className="item item-editing">
        <div className="item-edit">
          <label className="visually-hidden" htmlFor={`purpose-${purpose.id}`}>
            {t("purposes.nameLabel")}
          </label>
          <input
            id={`purpose-${purpose.id}`}
            className="input"
            type="text"
            value={value}
            autoFocus
            disabled={rename.isPending}
            aria-invalid={error ? true : undefined}
            onChange={(event) => {
              setValue(event.target.value);
              setError(null);
            }}
            onKeyDown={handleKeyDown}
          />
          {error && (
            <p className="field-error" role="alert">
              {t(error)}
            </p>
          )}
        </div>
        <div className="row-actions">
          <button
            type="button"
            className="icon-btn"
            title={t("common.save")}
            aria-label={t("common.save")}
            disabled={rename.isPending}
            onClick={() => void save()}
          >
            <CheckIcon size={17} />
          </button>
          <button
            type="button"
            className="icon-btn"
            title={t("common.cancel")}
            aria-label={t("common.cancel")}
            disabled={rename.isPending}
            onClick={onDone}
          >
            <CloseIcon size={17} />
          </button>
        </div>
      </li>
    );
  }

  return (
    <li className="item">
      <span className="item-name">{purpose.name}</span>
      <div className="row-actions">
        <button
          type="button"
          className="icon-btn"
          title={t("common.edit")}
          aria-label={`${t("common.edit")}: ${purpose.name}`}
          onClick={startEdit}
        >
          <PencilIcon size={16} />
        </button>
        <button
          type="button"
          className="icon-btn icon-btn-danger"
          title={t("common.delete")}
          aria-label={`${t("common.delete")}: ${purpose.name}`}
          onClick={onDelete}
        >
          <TrashIcon size={16} />
        </button>
      </div>
    </li>
  );
}

function DeletePurposeDialog({ purpose, onClose }: { purpose: Purpose | null; onClose: () => void }) {
  const t = useT();
  const archive = useArchivePurpose();

  async function confirm() {
    if (!purpose) return;
    try {
      await archive.mutateAsync(purpose.id);
      onClose();
    } catch (err) {
      if (isApiError(err, "PURPOSE_NOT_FOUND")) onClose();
    }
  }

  function close() {
    archive.reset();
    onClose();
  }

  const error =
    archive.isError && !isApiError(archive.error, "PURPOSE_NOT_FOUND")
      ? t(apiErrorKey(archive.error))
      : null;

  return (
    <ConfirmDialog
      open={purpose !== null}
      title={t("purposes.delete.title")}
      confirmLabel={t("common.delete")}
      pendingLabel={t("users.delete.pending")}
      cancelLabel={t("common.cancel")}
      pending={archive.isPending}
      error={error}
      danger
      onConfirm={() => void confirm()}
      onCancel={close}
    >
      <p>{purpose ? t("purposes.delete.text", { name: purpose.name }) : ""}</p>
    </ConfirmDialog>
  );
}
