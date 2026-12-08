import { useState } from "react";
import { VISIT_STATUSES, type VisitStatus } from "@/api/types";
import { useUpdateVisit } from "@/queries/visits";
import { useT } from "@/i18n/useT";

type Props = {
  visitId: string;
  status: VisitStatus;
  label: string;
  onError: () => void;
};

export function StatusSelect({ visitId, status, label, onError }: Props) {
  const t = useT();
  const update = useUpdateVisit();

  const [value, setValue] = useState<VisitStatus>(status);

  function handleChange(next: VisitStatus) {
    const previous = value;
    setValue(next);
    update.mutate(
      { id: visitId, input: { status: next } },
      {
        onError: () => {
          setValue(previous);
          onError();
        },
      },
    );
  }

  return (
    <label className="status-select" data-status={value} data-pending={update.isPending || undefined}>
      <span className="status-dot" aria-hidden="true" />
      <select
        value={value}
        disabled={update.isPending}
        aria-label={label}
        onChange={(event) => handleChange(event.target.value as VisitStatus)}
      >
        {VISIT_STATUSES.map((s) => (
          <option key={s} value={s}>
            {t(`status.${s}`)}
          </option>
        ))}
      </select>
    </label>
  );
}
