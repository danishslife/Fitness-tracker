import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import TextField from "@mui/material/TextField";
import { updateUser } from "../../api/AuthService";
import type { AuthUser } from "../../types/auth";
import { AccountDialogShell } from "./AccountDialogShell";

const passwordSchema = z
  .object({
    oldPassword: z.string().min(1, "Current password is required."),
    newPassword: z.string().min(8, "Password must be at least 8 characters."),
    confirmPassword: z
      .string()
      .min(8, "Password must be at least 8 characters."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords must match.",
    path: ["confirmPassword"],
  })
  .refine((data) => data.oldPassword !== data.newPassword, {
    message: "New password must be different from your current one.",
    path: ["newPassword"],
  });

type PasswordFormData = z.infer<typeof passwordSchema>;

type EditPasswordDialogProps = {
  onClose: () => void;
  onSaveSuccess: (user: AuthUser) => void;
};

export function EditPasswordDialog({
  onClose,
  onSaveSuccess,
}: EditPasswordDialogProps) {
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { isDirty, isValid, isSubmitting },
  } = useForm<PasswordFormData>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      oldPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
    mode: "onChange",
  });

  const onSubmit = handleSubmit(async (data) => {
    setSubmitError(null);
    try {
      const updated = await updateUser(
        undefined,
        undefined,
        data.oldPassword,
        data.newPassword,
      );
      onSaveSuccess(updated);
      onClose();
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : "Something went wrong.",
      );
    }
  });

  return (
    <AccountDialogShell
      open
      onClose={onClose}
      title="Change password"
      description="Enter your current password, then choose a new one (at least 8 characters)."
      submitError={submitError}
      isSubmitting={isSubmitting}
      canSubmit={isDirty && isValid}
      onSubmit={onSubmit}
    >
      <Controller
        name="oldPassword"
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
      <Controller
        name="newPassword"
        control={control}
        render={({ field, fieldState }) => (
          <TextField
            {...field}
            margin="normal"
            fullWidth
            label="New password"
            type="password"
            autoComplete="new-password"
            error={!!fieldState.error}
            helperText={fieldState.error?.message}
            value={field.value ?? ""}
          />
        )}
      />
      <Controller
        name="confirmPassword"
        control={control}
        render={({ field, fieldState }) => (
          <TextField
            {...field}
            margin="normal"
            fullWidth
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
            error={!!fieldState.error}
            helperText={fieldState.error?.message}
            value={field.value ?? ""}
          />
        )}
      />
    </AccountDialogShell>
  );
}