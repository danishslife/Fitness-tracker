import { useState } from "react";
import { deleteOneWorkoutTemplate } from "../../api/WorkoutTemplateService";
import { ConfirmDialog } from "../ConfirmDialog";

type DeleteTemplateDialogProps = {
  open: boolean;
  templateId: number | null;
  templateName: string;
  onClose: () => void;
  onSuccess: () => void;
};

export function DeleteTemplateDialog({
  open,
  templateId,
  templateName,
  onClose,
  onSuccess,
}: DeleteTemplateDialogProps) {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleConfirm = async () => {
    if (templateId == null) {
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await deleteOneWorkoutTemplate(templateId);
      onSuccess();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ConfirmDialog
      open={open}
      title="Delete template"
      message={`Delete "${templateName}"? This cannot be undone.`}
      confirmLabel="Delete"
      destructive
      error={error}
      isLoading={loading}
      onConfirm={() => void handleConfirm()}
      onClose={onClose}
    />
  );
}