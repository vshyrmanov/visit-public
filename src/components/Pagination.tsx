import { useT } from "@/i18n/useT";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/Icons";

type Props = {
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  onChange: (page: number) => void;
  disabled?: boolean;
};

function pageItems(page: number, totalPages: number): (number | "gap")[] {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);

  const items: (number | "gap")[] = [1];
  const from = Math.max(2, page - 1);
  const to = Math.min(totalPages - 1, page + 1);

  if (from > 2) items.push("gap");
  for (let p = from; p <= to; p++) items.push(p);
  if (to < totalPages - 1) items.push("gap");

  items.push(totalPages);
  return items;
}

export function Pagination({ page, totalPages, total, limit, onChange, disabled }: Props) {
  const t = useT();

  const from = total === 0 ? 0 : (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);

  return (
    <nav className="pagination" aria-label={t("pagination.label")}>
      <span className="pagination-info">{t("pagination.range", { from, to, total })}</span>

      {totalPages > 1 && (
        <div className="pagination-pages">
          <button
            type="button"
            className="icon-btn"
            disabled={disabled || page <= 1}
            aria-label={t("pagination.prev")}
            onClick={() => onChange(page - 1)}
          >
            <ChevronLeftIcon size={16} />
          </button>

          {pageItems(page, totalPages).map((item, index) =>
            item === "gap" ? (
              <span key={`gap-${index}`} className="pagination-gap" aria-hidden="true">
                …
              </span>
            ) : (
              <button
                key={item}
                type="button"
                className="pagination-page"
                disabled={disabled}
                aria-current={item === page ? "page" : undefined}
                onClick={() => onChange(item)}
              >
                {item}
              </button>
            ),
          )}

          <button
            type="button"
            className="icon-btn"
            disabled={disabled || page >= totalPages}
            aria-label={t("pagination.next")}
            onClick={() => onChange(page + 1)}
          >
            <ChevronRightIcon size={16} />
          </button>
        </div>
      )}
    </nav>
  );
}
