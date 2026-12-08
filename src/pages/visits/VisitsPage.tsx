import { Fragment, useEffect, useMemo, useState, type MouseEvent } from "react";
import { Link, Outlet, useLocation, useMatch, useNavigate, useSearchParams } from "react-router";
import type { SortOrder, Visit, VisitListParams, VisitSort } from "@/api/types";
import { useVisits } from "@/queries/visits";
import { useAuth } from "@/store/authStore";
import { useSettings } from "@/store/settingsStore";
import { useT } from "@/i18n/useT";
import { apiErrorKey } from "@/i18n/apiErrors";
import type { TKey } from "@/i18n/dictionaries";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useFlash } from "@/hooks/useFlash";
import { canWriteVisits } from "@/lib/permissions";
import { formatDate, formatDayHeading } from "@/lib/dates";
import { VisitDeleteDialog } from "@/components/VisitDeleteDialog";
import { Pagination } from "@/components/Pagination";
import { RowMenu } from "@/components/RowMenu";
import { StatusBadge } from "@/components/StatusBadge";
import { StatusSelect } from "@/components/StatusSelect";
import { CalendarIcon, PencilIcon, PlusIcon, SearchIcon, SortIcon, TrashIcon } from "@/components/Icons";
import type { VisitsOutletContext } from "@/pages/visits/VisitDrawer";

export type VisitsFlash = "created" | "updated" | "deleted" | "statusFailed";

const FLASH_KEYS: Record<VisitsFlash, TKey> = {
  created: "visits.flash.created",
  updated: "visits.flash.updated",
  deleted: "visits.flash.deleted",
  statusFailed: "visits.flash.statusFailed",
};

const PAGE_SIZE = 30;
const SORTS: VisitSort[] = ["visitDate", "receiveDate", "name", "createdAt"];

function readParams(search: URLSearchParams): VisitListParams {
  const page = Number(search.get("page"));
  const sort = search.get("sort") as VisitSort | null;
  const order = search.get("order");
  return {
    page: Number.isInteger(page) && page > 0 ? page : 1,
    limit: PAGE_SIZE,
    q: search.get("q")?.trim() ?? "",
    sort: sort && SORTS.includes(sort) ? sort : "visitDate",
    order: order === "asc" || order === "desc" ? order : "desc",
  };
}

function writeParams(p: VisitListParams): URLSearchParams {
  const out = new URLSearchParams();
  if (p.page > 1) out.set("page", String(p.page));
  if (p.q) out.set("q", p.q);
  if (p.sort !== "visitDate") out.set("sort", p.sort);
  if (p.order !== "desc") out.set("order", p.order);
  return out;
}

export function VisitsPage() {
  const t = useT();
  const lang = useSettings((s) => s.lang);
  const role = useAuth((s) => s.user?.role);
  const canWrite = canWriteVisits(role);
  const navigate = useNavigate();
  const location = useLocation();

  const activeId = useMatch("/visits/:visitId")?.params.visitId;

  function openVisit(id: string) {
    navigate(`/visits/${id}${location.search}`);
  }

  function handleRowClick(event: MouseEvent<HTMLTableRowElement>, id: string) {
    if ((event.target as HTMLElement).closest("a, button, select, label")) return;
    if (window.getSelection()?.toString()) return;
    openVisit(id);
  }

  const [searchParams, setSearchParams] = useSearchParams();
  const params = useMemo(() => readParams(searchParams), [searchParams]);

  function update(patch: Partial<VisitListParams>, replace = false) {
    setSearchParams(writeParams({ ...params, ...patch }), { replace });
  }

  const [searchText, setSearchText] = useState(params.q);
  const debouncedSearch = useDebouncedValue(searchText.trim());

  useEffect(() => {
    if (params.q !== searchText.trim()) setSearchText(params.q);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.q]);

  useEffect(() => {
    if (debouncedSearch !== params.q) update({ q: debouncedSearch, page: 1 }, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  const visits = useVisits(params);
  const [flash, setFlash] = useFlash<VisitsFlash>();

  const [toDelete, setToDelete] = useState<Visit | null>(null);

  function handleDeleted(visit: Visit) {
    setFlash("deleted");
    if (activeId === visit.id) navigate(`/visits${location.search}`, { replace: true });
  }

  const data = visits.data;
  useEffect(() => {
    if (data && data.items.length === 0 && data.total > 0 && params.page > data.totalPages) {
      update({ page: data.totalPages }, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, params.page]);

  const groupByDay = params.sort === "visitDate";

  return (
    <>
      <div className="page-head page-head-row">
        <div>
          <h1 className="page-title">{t("visits.title")}</h1>
          <p className="page-sub">{t("visits.sub")}</p>
        </div>
        {canWrite && (
          <Link to="/visits/new" className="btn">
            <PlusIcon size={17} />
            {t("visits.add")}
          </Link>
        )}
      </div>

      {flash && (
        <p className="flash" data-error={flash === "statusFailed" || undefined} role="status">
          {t(FLASH_KEYS[flash])}
        </p>
      )}

      <div className="panel">
        <div className="toolbar toolbar-row">
          <label className="search">
            <SearchIcon size={16} />
            <span className="visually-hidden">{t("common.search")}</span>
            <input
              type="search"
              className="search-input"
              value={searchText}
              placeholder={t("visits.searchPlaceholder")}
              onChange={(event) => setSearchText(event.target.value)}
            />
          </label>

          <div className="sort">
            <label className="visually-hidden" htmlFor="visits-sort">
              {t("visits.sort.label")}
            </label>
            <select
              id="visits-sort"
              className="input select select-compact"
              value={params.sort}
              onChange={(event) => update({ sort: event.target.value as VisitSort, page: 1 })}
            >
              {SORTS.map((s) => (
                <option key={s} value={s}>
                  {t(`visits.sort.${s}`)}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn btn-quiet btn-compact"
              aria-label={t(params.order === "desc" ? "visits.order.desc" : "visits.order.asc")}
              title={t(params.order === "desc" ? "visits.order.desc" : "visits.order.asc")}
              onClick={() => update({ order: (params.order === "desc" ? "asc" : "desc") as SortOrder, page: 1 })}
            >
              <SortIcon size={16} />
              {t(params.order === "desc" ? "visits.order.descShort" : "visits.order.ascShort")}
            </button>
          </div>
        </div>

        {visits.isPending && (
          <div className="panel-center">
            <div className="boot-dot" aria-hidden="true" />
          </div>
        )}

        {visits.isError && !data && (
          <div className="empty">
            <h2 className="empty-title">{t(apiErrorKey(visits.error, "errors.loadFailed"))}</h2>
            <button type="button" className="btn btn-quiet" onClick={() => void visits.refetch()}>
              {t("common.retry")}
            </button>
          </div>
        )}

        {data && data.total === 0 && (
          <div className="empty">
            <div className="empty-icon">
              <CalendarIcon size={30} />
            </div>
            <h2 className="empty-title">{t(params.q ? "visits.noMatches" : "visits.empty.title")}</h2>
            {!params.q && <p className="empty-text">{t("visits.empty.text")}</p>}
          </div>
        )}

        {data && data.items.length > 0 && (
          <>
            {}
            <div className="table-wrap" data-stale={visits.isPlaceholderData || undefined}>
              <table className="table">
                <thead>
                  <tr>
                    <th scope="col">{t("visits.col.name")}</th>
                    <th scope="col">{t("visits.col.visitDate")}</th>
                    <th scope="col" className="col-author">
                      {t("visits.col.author")}
                    </th>
                    <th scope="col">{t("visits.col.receiveDate")}</th>
                    <th scope="col">{t("visits.col.status")}</th>
                    {canWrite && (
                      <th scope="col" className="col-actions">
                        <span className="visually-hidden">{t("users.col.actions")}</span>
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((visit, index) => {
                    const prev = data.items[index - 1];
                    const newDay = groupByDay && visit.visitDate !== prev?.visitDate;
                    return (
                      <Fragment key={visit.id}>
                        {newDay && (
                          <tr className="day-row">
                            <th colSpan={canWrite ? 6 : 5} scope="rowgroup">
                              {formatDayHeading(visit.visitDate, lang)}
                            </th>
                          </tr>
                        )}
                        <tr
                          className="row-clickable"
                          data-active={visit.id === activeId || undefined}
                          onClick={(event) => handleRowClick(event, visit.id)}
                        >
                          <td>
                            {}
                            <Link to={`/visits/${visit.id}${location.search}`} className="cell-main row-link">
                              {visit.fullName}
                            </Link>
                            <div className="cell-sub">{formatDate(visit.birthDate)}</div>
                          </td>
                          <td className="cell-nowrap">{formatDate(visit.visitDate)}</td>
                          <td className="col-author">
                            {visit.createdBy?.fullName || visit.createdBy?.login || "—"}
                          </td>
                          <td className="cell-nowrap">{formatDate(visit.receiveDate) || "—"}</td>
                          <td>
                            {}
                            {canWrite ? (
                              <StatusSelect
                                key={visit.status}
                                visitId={visit.id}
                                status={visit.status}
                                label={`${t("visits.col.status")}: ${visit.fullName}`}
                                onError={() => setFlash("statusFailed")}
                              />
                            ) : (
                              <StatusBadge status={visit.status} />
                            )}
                          </td>
                          {canWrite && (
                            <td className="col-actions">
                              <RowMenu
                                label={t("visits.actions", { name: visit.fullName })}
                                items={[
                                  {
                                    label: t("common.edit"),
                                    icon: <PencilIcon size={16} />,
                                    onSelect: () => navigate(`/visits/${visit.id}/edit`),
                                  },
                                  {
                                    label: t("common.delete"),
                                    icon: <TrashIcon size={16} />,
                                    danger: true,
                                    onSelect: () => setToDelete(visit),
                                  },
                                ]}
                              />
                            </td>
                          )}
                        </tr>
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <Pagination
              page={data.page}
              totalPages={data.totalPages}
              total={data.total}
              limit={data.limit}
              disabled={visits.isPlaceholderData}
              onChange={(page) => {
                update({ page });
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            />
          </>
        )}
      </div>

      {}
      <Outlet
        context={
          {
            requestDelete: setToDelete,
            closePath: `/visits${location.search}`,
            showClientLink: true,
          } satisfies VisitsOutletContext
        }
      />

      <VisitDeleteDialog visit={toDelete} onClose={() => setToDelete(null)} onDeleted={handleDeleted} />
    </>
  );
}
