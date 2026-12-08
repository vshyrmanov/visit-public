import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { deactivateUser, listUsers } from "@/api/users";
import { isApiError } from "@/api/http";
import type { ManagedUser } from "@/api/types";
import { useAsync } from "@/hooks/useAsync";
import { useT } from "@/i18n/useT";
import { apiErrorKey } from "@/i18n/apiErrors";
import type { TKey } from "@/i18n/dictionaries";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { PencilIcon, PlusIcon, SearchIcon, TrashIcon, UsersIcon } from "@/components/Icons";

export type UsersFlash = "created" | "updated" | "deactivated";

const FLASH_KEYS: Record<UsersFlash, TKey> = {
  created: "users.flash.created",
  updated: "users.flash.updated",
  deactivated: "users.flash.deactivated",
};

function normalize(value: string): string {
  return value.toLocaleLowerCase("uk").trim();
}

export function UsersPage() {
  const t = useT();
  const location = useLocation();
  const navigate = useNavigate();

  const users = useAsync((signal) => listUsers(signal), []);

  const [query, setQuery] = useState("");

  const [flash, setFlash] = useState<UsersFlash | null>(() => {
    const state = location.state as { flash?: UsersFlash } | null;
    return state?.flash ?? null;
  });

  useEffect(() => {
    if (location.state) navigate(location.pathname, { replace: true, state: null });
  }, [location.state, location.pathname, navigate]);

  useEffect(() => {
    if (!flash) return;
    const timer = setTimeout(() => setFlash(null), 4000);
    return () => clearTimeout(timer);
  }, [flash]);

  const [toDelete, setToDelete] = useState<ManagedUser | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<TKey | null>(null);

  function askDelete(user: ManagedUser) {
    setDeleteError(null);
    setToDelete(user);
  }

  async function confirmDelete() {
    if (!toDelete) return;
    const id = toDelete.id;

    setDeleting(true);
    setDeleteError(null);
    try {
      await deactivateUser(id);
    } catch (err) {
      if (!isApiError(err, "USER_NOT_FOUND")) {
        setDeleteError(apiErrorKey(err));
        setDeleting(false);
        return;
      }
    }

    users.setData((list) => list.filter((user) => user.id !== id));
    setToDelete(null);
    setDeleting(false);
    setFlash("deactivated");
  }

  const list = users.status === "success" ? users.data : null;

  const filtered = useMemo(() => {
    if (!list) return [];
    const q = normalize(query);
    if (!q) return list;
    return list.filter((user) =>
      [user.fullName, user.login, user.position].some((field) => normalize(field).includes(q)),
    );
  }, [list, query]);

  return (
    <>
      <div className="page-head page-head-row">
        <div>
          <h1 className="page-title">{t("users.title")}</h1>
          <p className="page-sub">{t("users.sub")}</p>
        </div>
        <Link to="/admin/users/new" className="btn">
          <PlusIcon size={17} />
          {t("users.add")}
        </Link>
      </div>

      {flash && (
        <p className="flash" role="status">
          {t(FLASH_KEYS[flash])}
        </p>
      )}

      {users.status === "loading" && (
        <div className="panel panel-center">
          <div className="boot-dot" aria-hidden="true" />
        </div>
      )}

      {users.status === "error" && (
        <div className="panel empty">
          <h2 className="empty-title">{t(apiErrorKey(users.error, "errors.loadFailed"))}</h2>
          <button type="button" className="btn btn-quiet" onClick={users.reload}>
            {t("common.retry")}
          </button>
        </div>
      )}

      {list && list.length === 0 && (
        <div className="panel empty">
          <div className="empty-icon">
            <UsersIcon size={30} />
          </div>
          <h2 className="empty-title">{t("users.empty.title")}</h2>
          <p className="empty-text">{t("users.empty.text")}</p>
        </div>
      )}

      {list && list.length > 0 && (
        <div className="panel">
          <div className="toolbar">
            <label className="search">
              <SearchIcon size={16} />
              <span className="visually-hidden">{t("common.search")}</span>
              <input
                type="search"
                className="search-input"
                value={query}
                placeholder={t("users.searchPlaceholder")}
                onChange={(event) => setQuery(event.target.value)}
              />
            </label>
          </div>

          {filtered.length === 0 ? (
            <p className="table-empty">{t("users.noMatches")}</p>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th scope="col">{t("users.col.name")}</th>
                    <th scope="col" className="col-position">
                      {t("users.col.position")}
                    </th>
                    <th scope="col">{t("users.col.role")}</th>
                    <th scope="col" className="col-actions">
                      <span className="visually-hidden">{t("users.col.actions")}</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((user) => (
                    <tr key={user.id}>
                      <td>
                        <div className="cell-main">{user.fullName}</div>
                        <div className="cell-sub">{user.login}</div>
                      </td>
                      <td className="col-position">{user.position}</td>
                      <td>
                        <span className="badge">{t(`role.${user.role}`)}</span>
                      </td>
                      <td className="col-actions">
                        <div className="row-actions">
                          <Link
                            to={`/admin/users/${user.id}`}
                            className="icon-btn"
                            title={t("common.edit")}
                            aria-label={`${t("common.edit")}: ${user.fullName}`}
                          >
                            <PencilIcon size={16} />
                          </Link>
                          <button
                            type="button"
                            className="icon-btn icon-btn-danger"
                            title={t("common.delete")}
                            aria-label={`${t("common.delete")}: ${user.fullName}`}
                            onClick={() => askDelete(user)}
                          >
                            <TrashIcon size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={toDelete !== null}
        title={t("users.delete.title")}
        confirmLabel={t("users.delete.confirm")}
        pendingLabel={t("users.delete.pending")}
        cancelLabel={t("common.cancel")}
        pending={deleting}
        error={deleteError ? t(deleteError) : null}
        danger
        onConfirm={() => void confirmDelete()}
        onCancel={() => setToDelete(null)}
      >
        {}
        {toDelete && <DeleteText template={t("users.delete.text")} name={toDelete.fullName} />}
      </ConfirmDialog>
    </>
  );
}

function DeleteText({ template, name }: { template: string; name: string }) {
  const [before, after] = template.split("{name}");
  return (
    <p>
      {before}
      <strong>{name}</strong>
      {after}
    </p>
  );
}
