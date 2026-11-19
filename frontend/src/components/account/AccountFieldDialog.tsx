import type { AuthUser } from "../../types/auth";
import { type AccountFieldDialogMode } from "./AccountField";
import { EditNameDialog } from "./EditNameDialog";
import { EditPasswordDialog } from "./EditPasswordDialog";

type AccountFormDialogProps = {
  onClose: () => void;
  mode: AccountFieldDialogMode;
  initialValue?: string;
  onSaveSuccess: (user: AuthUser) => void;
};

export function AccountFormDialog({
  onClose,
  mode,
  initialValue = "",
  onSaveSuccess,
}: AccountFormDialogProps) {
  if (mode === "editPass") {
    return (
      <EditPasswordDialog onClose={onClose} onSaveSuccess={onSaveSuccess} />
    );
  }

  return (
    <EditNameDialog
      mode={mode}
      initialValue={initialValue}
      onClose={onClose}
      onSaveSuccess={onSaveSuccess}
    />
  );
}