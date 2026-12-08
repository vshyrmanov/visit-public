import { useEffect, useRef } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router";
import { isApiError } from "@/api/http";
import type { Visit } from "@/api/types";
import { useVisit } from "@/queries/visits";
import { useAuth } from "@/store/authStore";
import { useSettings } from "@/store/settingsStore";
import { useT } from "@/i18n/useT";
import { apiErrorKey } from "@/i18n/apiErrors";
import { canWriteVisits } from "@/lib/permissions";
import { formatDate, formatDateTime } from "@/lib/dates";
import { formatPhone } from "@/lib/phone";
import { StatusBadge } from "@/components/StatusBadge";
import { CloseIcon, PencilIcon, TrashIcon } from "@/components/Icons";

export type VisitsOutletContext = {
  requestDelete: (visit: Visit) => void;
  closePath: string;
  showClientLink: boolean;
};

export function VisitDrawerRoute() {
  const { visitId } = useParams();
  const navigate = useNavigate();
  const { requestDelete, closePath, showClientLink } = useOutletContext<VisitsOutletContext>();
  if (!visitId) return null;
  return (
    <VisitDrawer
      visitId={visitId}
      onClose={() => navigate(closePath)}
      onRequestDelete={requestDelete}
      showClientLink={showClientLink}
    />
  );
}

type DrawerProps = {
  visitId: string;
  onClose: () => void;
  onRequestDelete: (visit: Visit) => void;
  showClientLink: boolean;
};

export function VisitDrawer({ visitId, onClose, onRequestDelete, showClientLink }: DrawerProps) {
  const id = visitId;
  const t = useT();
  const canWrite = canWriteVisits(useAuth((s) => s.user?.role));

  const visit = useVisit(id);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const close = onClose;

  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !document.querySelector("dialog[open]")) closeRef.current();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    titleRef.current?.focus();
  }, [id]);

  const data = visit.data;

  return (
    <aside className="drawer" role="dialog" aria-modal="false" aria-labelledby="drawer-title">
      <header className="drawer-head">
        <div className="drawer-head-text">
          <h2 id="drawer-title" ref={titleRef} tabIndex={-1} className="drawer-title">
            {data ? data.fullName : t("visits.details.title")}
          </h2>
          {data && <StatusBadge status={data.status} />}
        </div>
        <button
          type="button"
          className="icon-btn"
          aria-label={t("visits.details.close")}
          title={t("visits.details.close")}
          onClick={close}
        >
          <CloseIcon />
        </button>
      </header>

      <div className="drawer-body">
        {!data && visit.isPending && (
          <div className="panel-center">
            <div className="boot-dot" aria-hidden="true" />
          </div>
        )}

        {!data && visit.isError && (
          <div className="empty">
            <h3 className="empty-title">
              {isApiError(visit.error, "VISIT_NOT_FOUND")
                ? t("visits.form.notFound")
                : t(apiErrorKey(visit.error, "errors.loadFailed"))}
            </h3>
          </div>
        )}

        {data && <VisitDetails visit={data} showClientLink={showClientLink} />}
      </div>

      {data && canWrite && (
        <footer className="drawer-foot">
          <button type="button" className="btn btn-quiet btn-danger-quiet" onClick={() => onRequestDelete(data)}>
            <TrashIcon size={16} />
            {t("common.delete")}
          </button>
          <Link to={`/visits/${data.id}/edit`} className="btn">
            <PencilIcon size={16} />
            {t("common.edit")}
          </Link>
        </footer>
      )}
    </aside>
  );
}

function VisitDetails({ visit, showClientLink }: { visit: Visit; showClientLink: boolean }) {
  const t = useT();
  const lang = useSettings((s) => s.lang);
  const empty = <span className="detail-empty">—</span>;

  return (
    <>
      <section className="detail-section">
        <div className="detail-section-head">
          <h3 className="detail-section-title">{t("visits.form.person")}</h3>
          {showClientLink && visit.clientId && (
            <Link to={`/clients/${visit.clientId}`} className="detail-link detail-section-link">
              {t("clients.profile")}
            </Link>
          )}
        </div>
        <dl className="details">
          <dt>{t("visits.f.lastName")}</dt>
          <dd>{visit.lastName}</dd>
          <dt>{t("visits.f.firstName")}</dt>
          <dd>{visit.firstName}</dd>
          <dt>{t("visits.f.middleName")}</dt>
          <dd>{visit.middleName ?? empty}</dd>
          <dt>{t("visits.f.birthDate")}</dt>
          <dd>{formatDate(visit.birthDate)}</dd>
          <dt>{t("visits.f.eid")}</dt>
          <dd className="detail-mono">{visit.eid ?? empty}</dd>
          <dt>{t("visits.f.phone")}</dt>
          <dd>
            {}
            {visit.phone ? (
              <a className="detail-link" href={`tel:${visit.phone}`}>
                {formatPhone(visit.phone)}
              </a>
            ) : (
              empty
            )}
          </dd>
        </dl>
      </section>

      <section className="detail-section">
        <h3 className="detail-section-title">{t("visits.form.visit")}</h3>
        <dl className="details">
          <dt>{t("visits.f.visitDate")}</dt>
          <dd>{formatDate(visit.visitDate)}</dd>
          <dt>{t("visits.f.receiveDate")}</dt>
          <dd>{visit.receiveDate ? formatDate(visit.receiveDate) : empty}</dd>
          <dt>{t("visits.f.status")}</dt>
          <dd>
            <StatusBadge status={visit.status} />
          </dd>
          <dt>{t("visits.f.purposes")}</dt>
          <dd>
            <span className="chips">
              {visit.purposes.map((p) => (
                <span key={p.id} className="chip">
                  {p.name}
                  {p.isArchived && <span className="chip-note"> · {t("visits.form.archived")}</span>}
                </span>
              ))}
            </span>
          </dd>
        </dl>
      </section>

      <section className="detail-section">
        <h3 className="detail-section-title">{t("visits.f.notes")}</h3>
        {visit.notes ? <p className="detail-notes">{visit.notes}</p> : <p className="detail-empty">{t("visits.details.noNotes")}</p>}
      </section>

      <section className="detail-section detail-meta">
        <dl className="details">
          <dt>{t("visits.details.author")}</dt>
          <dd>{visit.createdBy?.fullName || visit.createdBy?.login || empty}</dd>
          <dt>{t("visits.details.createdAt")}</dt>
          <dd>{formatDateTime(visit.createdAt, lang)}</dd>
          {visit.updatedAt !== visit.createdAt && (
            <>
              <dt>{t("visits.details.updatedAt")}</dt>
              <dd>{formatDateTime(visit.updatedAt, lang)}</dd>
            </>
          )}
        </dl>
      </section>
    </>
  );
}
