import { Fragment, useState } from "react";
import { Link, useSearchParams } from "react-router";
import type { Activity, ActivityAction } from "@/api/types";
import { useActivities } from "@/queries/activities";
import { useSettings } from "@/store/settingsStore";
import { useT } from "@/i18n/useT";
import { apiErrorKey } from "@/i18n/apiErrors";
import type { TKey } from "@/i18n/dictionaries";
import { formatDate, formatDateTime } from "@/lib/dates";
import { Pagination } from "@/components/Pagination";
import { ActivityIcon, ChevronDownIcon } from "@/components/Icons";
import { diffRows } from "@/pages/activity/activityDiff";

const PAGE_SIZE = 30;

const ACTION_KEYS: Record<ActivityAction, TKey> = {
  create: "activity.action.create",
  update: "activity.action.update",
  delete: "activity.action.delete",
};

function actionKey(item: Activity): TKey {
  return item.entity === "client" ? "activity.action.clientUpdate" : ACTION_KEYS[item.action];
}

export function ActivityPage() {
  const t = useT();
  const lang = useSettings((s) => s.lang);

  const [searchParams, setSearchParams] = useSearchParams();
  const pageParam = Number(searchParams.get("page"));
  const page = Number.isInteger(pageParam) && pageParam > 0 ? pageParam : 1;

  const activities = useActivities(page, PAGE_SIZE);
  const data = activities.data;

  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());

  function toggle(id: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <>
      <div className="page-head">
        <h1 className="page-title">{t("activity.title")}</h1>
        <p className="page-sub">{t("activity.sub")}</p>
      </div>

      <div className="panel">
        {activities.isPending && (
          <div className="panel-center">
            <div className="boot-dot" aria-hidden="true" />
          </div>
        )}

        {activities.isError && !data && (
          <div className="empty">
            <h2 className="empty-title">{t(apiErrorKey(activities.error, "errors.loadFailed"))}</h2>
            <button type="button" className="btn btn-quiet" onClick={() => void activities.refetch()}>
              {t("common.retry")}
            </button>
          </div>
        )}

        {data && data.total === 0 && (
          <div className="empty">
            <div className="empty-icon">
              <ActivityIcon size={30} />
            </div>
            <h2 className="empty-title">{t("activity.empty.title")}</h2>
            <p className="empty-text">{t("activity.empty.text")}</p>
          </div>
        )}

        {data && data.items.length > 0 && (
          <>
            <div className="table-wrap" data-stale={activities.isPlaceholderData || undefined}>
              <table className="table">
                <thead>
                  <tr>
                    <th scope="col">{t("activity.col.time")}</th>
                    <th scope="col">{t("activity.col.action")}</th>
                    <th scope="col">{t("activity.col.subject")}</th>
                    <th scope="col">{t("activity.col.actor")}</th>
                    <th scope="col" className="col-actions">
                      <span className="visually-hidden">{t("activity.col.details")}</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((item) => {
                    const open = expanded.has(item.id);
                    const detailsId = `activity-${item.id}`;
                    return (
                      <Fragment key={item.id}>
                        <tr className="row-clickable" data-active={open || undefined} onClick={() => toggle(item.id)}>
                          <td className="cell-nowrap cell-time">{formatDateTime(item.createdAt, lang, true)}</td>
                          <td>
                            <span className="action" data-action={item.action}>
                              <span className="status-dot" aria-hidden="true" />
                              {t(actionKey(item))}
                            </span>
                          </td>
                          <td>
                            <div className="cell-main">{item.subjectName}</div>
                            <div className="cell-sub">{formatDate(item.subjectBirthDate)}</div>
                          </td>
                          <td>
                            <div>{item.actor.name}</div>
                            <div className="cell-sub">{t(`role.${item.actor.role}`)}</div>
                          </td>
                          <td className="col-actions">
                            {}
                            <button
                              type="button"
                              className="icon-btn expand-btn"
                              aria-expanded={open}
                              aria-controls={detailsId}
                              aria-label={t(open ? "activity.collapse" : "activity.expand")}
                              title={t(open ? "activity.collapse" : "activity.expand")}
                              onClick={(event) => {
                                event.stopPropagation();
                                toggle(item.id);
                              }}
                            >
                              <ChevronDownIcon size={16} />
                            </button>
                          </td>
                        </tr>

                        {open && (
                          <tr className="detail-row" id={detailsId}>
                            <td colSpan={5}>
                              <ActivityDetails activity={item} />
                            </td>
                          </tr>
                        )}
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
              disabled={activities.isPlaceholderData}
              onChange={(next) => {
                setSearchParams(next > 1 ? { page: String(next) } : {});
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            />
          </>
        )}
      </div>
    </>
  );
}

const CAPTION_KEYS: Record<ActivityAction, TKey> = {
  create: "activity.diff.created",
  update: "activity.diff.updated",
  delete: "activity.diff.deleted",
};

function ActivityDetails({ activity }: { activity: Activity }) {
  const t = useT();
  const rows = diffRows(activity, t);
  const empty = <span className="detail-empty">—</span>;
  const isClient = activity.entity === "client";

  return (
    <div className="diff">
      <div className="diff-head">
        <p className="diff-caption">
          {t(isClient ? "activity.diff.clientUpdated" : CAPTION_KEYS[activity.action])}
        </p>
        {}
        {isClient ? (
          <Link to={`/clients/${activity.entityId}`} className="detail-link diff-link">
            {t("activity.openClient")}
          </Link>
        ) : (
          activity.action !== "delete" && (
            <Link to={`/visits/${activity.entityId}`} className="detail-link diff-link">
              {t("activity.openVisit")}
            </Link>
          )
        )}
      </div>

      {rows.length === 0 ? (
        <p className="detail-empty">{t("activity.noChanges")}</p>
      ) : (
        <table className="diff-table">
          <thead>
            <tr>
              <th scope="col">{t("activity.diff.field")}</th>
              {activity.action !== "create" && <th scope="col">{t("activity.diff.before")}</th>}
              {activity.action !== "delete" && <th scope="col">{t("activity.diff.after")}</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.field}>
                <th scope="row">{row.label}</th>
                {activity.action !== "create" && (
                  <td className={activity.action === "update" ? "diff-before" : undefined}>
                    {row.before || empty}
                  </td>
                )}
                {activity.action !== "delete" && (
                  <td className={activity.action === "update" ? "diff-after" : undefined}>
                    {row.after || empty}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
