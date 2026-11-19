import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import TextField from "@mui/material/TextField";
import { updateUser } from "../../api/AuthService";
import type { AuthUser } from "../../types/auth";
import { AccountDialogShell } from "./AccountDialogShell";

export type EditNameDialogMode = "editFirst" | "editLast";

const nameSchema = z.object({
  name: z.string().trim().min(1, "Name can't be empty."),
});

type NameFormData = z.infer<typeof nameSchema>;

const copyByMode: Record<
  EditNameDialogMode,
  { title: string; fieldLabel: string }
> = {
  editFirst: {
    title: "Change first name",
    fieldLabel: "First name",
  },
  editLast: {
    title: "Change last name",
    fieldLabel: "Last name",
  },
};

type EditNameDialogProps = {
  mode: EditNameDialogMode;
  initialValue: string;
  onClose: () => void;
  onSaveSuccess: (user: AuthUser) => void;
};

export function EditNameDialog({
  mode,
  initialValue,
  onClose,
  onSaveSuccess,
}: EditNameDialogProps) {
  const [submitError, setSubmitError] = useState<string | null>(null);
  const { title, fieldLabel } = copyByMode[mode];
  const description = "This is the name shown on your account.";

  const {
    control,
    handleSubmit,
    formState: { isDirty, isValid, isSubmitting },
  } = useForm<NameFormData>({
    resolver: zodResolver(nameSchema),
    defaultValues: { name: initialValue },
    mode: "onChange",
  });

  const onSubmit = handleSubmit(async (data) => {
    setSubmitError(null);
    try {
      const updated =
        mode === "editFirst"
          ? await updateUser(data.name)
          : await updateUser(undefined, data.name);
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
      title={title}
      description={description}
      submitError={submitError}
      isSubmitting={isSubmitting}
      canSubmit={isDirty && isValid}
      onSubmit={onSubmit}
    >
      <Controller
        name="name"
        control={control}
        render={({ field, fieldState }) => (
          <TextField
            {...field}
            autoFocus
            margin="normal"
            fullWidth
            label={fieldLabel}
            type="text"
            error={!!fieldState.error}
            helperText={fieldState.error?.message}
            value={field.value ?? ""}
          />
        )}
      />
    </AccountDialogShell>
  );
}