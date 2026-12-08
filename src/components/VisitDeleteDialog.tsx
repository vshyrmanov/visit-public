import { isApiError } from "@/api/http";
import type { Visit } from "@/api/types";
import { useDeleteVisit } from "@/queries/visits";
import { useT } from "@/i18n/useT";
import { apiErrorKey } from "@/i18n/apiErrors";
import { formatDate } from "@/lib/dates";
import { ConfirmDialog } from "@/components/ConfirmDialog";

type Props = {
  visit: Visit | null;
  onClose: () => void;
  onDeleted: (visit: Visit) => void;
};

export function VisitDeleteDialog({ visit, onClose, onDeleted }: Props) {
  const t = useT();
  const deleteVisit = useDeleteVisit();

  async function confirm() {
    if (!visit) return;
    try {
      await deleteVisit.mutateAsync(visit.id);
    } catch (err) {
      if (!isApiError(err, "VISIT_NOT_FOUND")) return;
    }
    deleteVisit.reset();
    onClose();
    onDeleted(visit);
  }

  function close() {
    deleteVisit.reset();
    onClose();
  }

  const error =
    deleteVisit.isError && !isApiError(deleteVisit.error, "VISIT_NOT_FOUND")
      ? t(apiErrorKey(deleteVisit.error))
      : null;

  return (
    <ConfirmDialog
      open={visit !== null}
      title={t("visits.delete.title")}
      confirmLabel={t("common.delete")}
      pendingLabel={t("users.delete.pending")}
      cancelLabel={t("common.cancel")}
      pending={deleteVisit.isPending}
      error={error}
      danger
      onConfirm={() => void confirm()}
      onCancel={close}
    >
      {visit && (
        <p>{t("visits.delete.text", { name: visit.fullName, date: formatDate(visit.visitDate) })}</p>
      )}
    </ConfirmDialog>
  );
}
