import { useEffect, useMemo, useState, type MouseEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import type { Client } from "@/api/types";
import { useClientLookup, useClients } from "@/queries/clients";
import { useAuth } from "@/store/authStore";
import { useRegistry } from "@/store/registryStore";
import { useT } from "@/i18n/useT";
import { apiErrorKey } from "@/i18n/apiErrors";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { canWriteVisits } from "@/lib/permissions";
import { formatDate } from "@/lib/dates";
import { searchRegistry, toLookupKey } from "@/lib/registry/match";
import type { RegistryPerson } from "@/lib/registry/types";
import { ClientsIcon, PlusIcon, SearchIcon } from "@/components/Icons";
import { RegistryImport } from "@/pages/clients/RegistryImport";
import { rememberClientsQuery } from "@/pages/clients/clientsSearch";

const MIN_QUERY = 2;
const LIMIT = 50;

type Row = { kind: "client"; client: Client } | { kind: "registry"; person: RegistryPerson };

export function ClientsPage() {
  const t = useT();
  const navigate = useNavigate();
  const canWrite = canWriteVisits(useAuth((s) => s.user?.role));
  const people = useRegistry((s) => s.people);

  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get("q")?.trim() ?? "";
  const [searchText, setSearchText] = useState(q);
  const debouncedSearch = useDebouncedValue(searchText.trim());

  useEffect(() => {
    if (debouncedSearch !== q) setSearchParams(debouncedSearch ? { q: debouncedSearch } : {}, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  useEffect(() => {
    if (q !== searchText.trim()) setSearchText(q);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  useEffect(() => rememberClientsQuery(q), [q]);

  const active = q.length >= MIN_QUERY;

  const clients = useClients({ page: 1, limit: LIMIT, q }, active);

  const registryHits = useMemo(
    () => (active ? searchRegistry(people, q, LIMIT) : { items: [], total: 0 }),
    [people, q, active],
  );
  const lookupKeys = useMemo(() => registryHits.items.map(toLookupKey), [registryHits]);
  const lookup = useClientLookup(lookupKeys);

  const serverReady = clients.isSuccess && !clients.isPlaceholderData;
  const lookupReady = lookupKeys.length === 0 || (lookup.isSuccess && !lookup.isPlaceholderData);

  const rows = useMemo<Row[] | null>(() => {
    if (!active || !serverReady || !lookupReady) return null;

    const result: Row[] = [];
    const seen = new Set<string>();
    for (const client of clients.data?.items ?? []) {
      result.push({ kind: "client", client });
      seen.add(client.id);
    }
    registryHits.items.forEach((person, i) => {
      const client = lookupKeys.length > 0 ? lookup.data?.[i] : null;
      if (client) {
        if (!seen.has(client.id)) {
          result.push({ kind: "client", client });
          seen.add(client.id);
        }
      } else {
        result.push({ kind: "registry", person });
      }
    });
    return result;
  }, [active, serverReady, lookupReady, clients.data, lookup.data, registryHits, lookupKeys]);

  const [shown, setShown] = useState<Row[] | null>(rows);
  if (rows && rows !== shown) setShown(rows);
  const visible = active ? (rows ?? shown) : null;
  const stale = active && rows === null && shown !== null;

  const truncated = (clients.data?.total ?? 0) > LIMIT || registryHits.total > LIMIT;
  const loadError = clients.error ?? lookup.error;

  function handleRowClick(event: MouseEvent<HTMLTableRowElement>, to: string) {
    if ((event.target as HTMLElement).closest("a, button")) return;
    if (window.getSelection()?.toString()) return;
    navigate(to);
  }

  return (
    <>
      <div className="page-head">
        <h1 className="page-title">{t("clients.title")}</h1>
        <p className="page-sub">{t("clients.sub")}</p>
      </div>

      <div className="panel">
        <div className="toolbar toolbar-row">
          <label className="search">
            <SearchIcon size={16} />
            <span className="visually-hidden">{t("common.search")}</span>
            <input
              type="search"
              className="search-input"
              value={searchText}
              placeholder={t("clients.searchPlaceholder")}
              onChange={(event) => setSearchText(event.target.value)}
            />
          </label>
          <RegistryImport />
        </div>

        {!active && (
          <div className="empty">
            <div className="empty-icon">
              <ClientsIcon size={30} />
            </div>
            <h2 className="empty-title">{t("clients.search.title")}</h2>
            <p className="empty-text">{t(people.length > 0 ? "clients.search.text" : "clients.search.noRegistry")}</p>
          </div>
        )}

        {active && !visible && !loadError && (
          <div className="panel-center">
            <div className="boot-dot" aria-hidden="true" />
          </div>
        )}

        {active && loadError && !visible && (
          <div className="empty">
            <h2 className="empty-title">{t(apiErrorKey(loadError, "errors.loadFailed"))}</h2>
            <button
              type="button"
              className="btn btn-quiet"
              onClick={() => {
                void clients.refetch();
                if (lookupKeys.length > 0) void lookup.refetch();
              }}
            >
              {t("common.retry")}
            </button>
          </div>
        )}

        {visible && visible.length === 0 && (
          <div className="empty">
            <h2 className="empty-title">{t("clients.noMatches")}</h2>
          </div>
        )}

        {visible && visible.length > 0 && (
          <>
            <div className="table-wrap" data-stale={stale || undefined}>
              <table className="table">
                <thead>
                  <tr>
                    <th scope="col">{t("clients.col.name")}</th>
                    <th scope="col">{t("visits.f.birthDate")}</th>
                    <th scope="col">{t("visits.f.eid")}</th>
                    {canWrite && (
                      <th scope="col" className="col-actions">
                        <span className="visually-hidden">{t("users.col.actions")}</span>
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {visible.map((row) =>
                    row.kind === "client" ? (
                      <tr
                        key={`c-${row.client.id}`}
                        className="row-clickable"
                        onClick={(e) => handleRowClick(e, `/clients/${row.client.id}`)}
                      >
                        <td>
                          {}
                          <Link to={`/clients/${row.client.id}`} className="cell-main row-link">
                            {row.client.fullName}
                          </Link>
                        </td>
                        <td className="cell-nowrap">{formatDate(row.client.birthDate)}</td>
                        <td className="cell-nowrap detail-mono">{row.client.eid ?? "—"}</td>
                        {canWrite && (
                          <td className="col-actions">
                            <CreateVisitLink
                              to={`/visits/new?clientId=${row.client.id}`}
                              name={row.client.fullName}
                            />
                          </td>
                        )}
                      </tr>
                    ) : (
                      <tr
                        key={`r-${row.person.row}`}
                        className="row-clickable"
                        onClick={(e) => handleRowClick(e, `/clients/registry/${row.person.row}`)}
                      >
                        <td>
                          <Link to={`/clients/registry/${row.person.row}`} className="cell-main row-link">
                            {registryName(row.person)}
                          </Link>{" "}
                          <span className="badge">{t("clients.fromRegistry")}</span>
                        </td>
                        <td className="cell-nowrap">{formatDate(row.person.birthDate)}</td>
                        <td className="cell-nowrap detail-mono">{row.person.eid ?? "—"}</td>
                        {canWrite && (
                          <td className="col-actions">
                            <CreateVisitLink
                              to={`/visits/new?registryRow=${row.person.row}`}
                              name={registryName(row.person)}
                            />
                          </td>
                        )}
                      </tr>
                    ),
                  )}
                </tbody>
              </table>
            </div>

            {truncated && <p className="table-note">{t("clients.tooMany", { count: LIMIT })}</p>}
          </>
        )}
      </div>
    </>
  );
}

function registryName(p: RegistryPerson): string {
  return [p.lastName, p.firstName, p.middleName].filter(Boolean).join(" ");
}

function CreateVisitLink({ to, name }: { to: string; name: string }) {
  const t = useT();
  return (
    <Link to={to} className="btn btn-quiet btn-compact" aria-label={`${t("clients.createVisit")}: ${name}`}>
      <PlusIcon size={15} />
      {t("clients.createVisit")}
    </Link>
  );
}
