import type { VisitStatus } from "@/api/types";
import { useT } from "@/i18n/useT";

export function StatusBadge({ status }: { status: VisitStatus }) {
  const t = useT();
  return (
    <span className="status" data-status={status}>
      <span className="status-dot" aria-hidden="true" />
      {t(`status.${status}`)}
    </span>
  );
}
