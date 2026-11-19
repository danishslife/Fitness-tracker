import type { BaseSyntheticEvent, ReactNode } from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";

type AccountDialogShellProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  description: string;
  submitError: string | null;
  isSubmitting: boolean;
  canSubmit: boolean;
  onSubmit: (event?: BaseSyntheticEvent) => void | Promise<void>;
  submitLabel?: string;
  children: ReactNode;
};

export function AccountDialogShell({
  open,
  onClose,
  title,
  description,
  submitError,
  isSubmitting,
  canSubmit,
  onSubmit,
  submitLabel = "SAVE",
  children,
}: AccountDialogShellProps) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      slotProps={{
        paper: {
          component: "form",
          onSubmit,
        },
      }}
    >
      <DialogTitle
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        {title}
        <IconButton aria-label="close" onClick={onClose} disabled={isSubmitting}>
          ✕
        </IconButton>
      </DialogTitle>
      <DialogContent>
        {submitError ? (
          <Alert severity="error" sx={{ mb: 1 }}>
            {submitError}
          </Alert>
        ) : null}
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          {description}
        </Typography>
        {children}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button
          type="submit"
          variant="contained"
          disabled={!canSubmit || isSubmitting}
          color={submitLabel === "DELETE" ? "error" : "primary"}
        >
          {submitLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}