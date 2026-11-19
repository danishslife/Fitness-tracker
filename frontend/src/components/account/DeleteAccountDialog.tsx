import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import TextField from "@mui/material/TextField";
import { useNavigate } from "react-router-dom";
import { deleteUser } from "../../api/AuthService";
import { useUser } from "../../auth/useUser";
import { AccountDialogShell } from "./AccountDialogShell";

const deleteSchema = z.object({
  password: z.string().min(1, "Current password is required."),
});

type DeleteFormData = z.infer<typeof deleteSchema>;

type DeleteAccountDialogProps = {
  open: boolean;
  onClose: () => void;
};

export function DeleteAccountDialog({ open, onClose }: DeleteAccountDialogProps) {
  const navigate = useNavigate();
  const { clearUser } = useUser();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    reset,
    formState: { isValid, isSubmitting },
  } = useForm<DeleteFormData>({
    resolver: zodResolver(deleteSchema),
    defaultValues: { password: "" },
    mode: "onChange",
  });

  const handleClose = () => {
    if (isSubmitting) return;
    setSubmitError(null);
    reset();
    onClose();
  };

  const onSubmit = handleSubmit(async (data) => {
    setSubmitError(null);
    try {
      await deleteUser(data.password);
      clearUser();
      handleClose();
      navigate("/login", { replace: true });
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : "Something went wrong.",
      );
    }
  });

  return (
    <AccountDialogShell
      open={open}
      onClose={handleClose}
      title="Delete your account"
      description="This permanently deletes your account and all custom exercises you created. Enter your current password to confirm."
      submitError={submitError}
      isSubmitting={isSubmitting}
      canSubmit={isValid}
      onSubmit={onSubmit}
      submitLabel="DELETE"
    >
      <Controller
        name="password"
        control={control}
        render={({ field, fieldState }) => (
          <TextField
            {...field}
            autoFocus
            margin="normal"
            fullWidth
            label="Current password"
            type="password"
            autoComplete="current-password"
            error={!!fieldState.error}
            helperText={fieldState.error?.message}
            value={field.value ?? ""}
          />
        )}
      />
    </AccountDialogShell>
  );
}