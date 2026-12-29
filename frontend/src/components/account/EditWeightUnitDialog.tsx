import { useState, type BaseSyntheticEvent } from "react";
import FormControl from "@mui/material/FormControl";
import FormLabel from "@mui/material/FormLabel";
import RadioGroup from "@mui/material/RadioGroup";
import FormControlLabel from "@mui/material/FormControlLabel";
import Radio from "@mui/material/Radio";
import { updateUser } from "../../api/AuthService";
import type { AuthUser, WeightUnit } from "../../types/auth";
import { AccountDialogShell } from "./AccountDialogShell";

type EditWeightUnitDialogProps = {
  open: boolean;
  initialUnit: WeightUnit;
  onClose: () => void;
  onSaveSuccess: (user: AuthUser) => void;
};

export function EditWeightUnitDialog({
  open,
  initialUnit,
  onClose,
  onSaveSuccess,
}: EditWeightUnitDialogProps) {
  const [unit, setUnit] = useState<WeightUnit>(initialUnit);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isDirty = unit !== initialUnit;

  const handleSubmit = async (event?: BaseSyntheticEvent) => {
    event?.preventDefault();
    if (!isDirty) {
      onClose();
      return;
    }
    setSubmitError(null);
    setIsSubmitting(true);
    try {
      const user = await updateUser(
        undefined,
        undefined,
        undefined,
        undefined,
        unit,
      );
      onSaveSuccess(user);
      onClose();
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : "Failed to update preference",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AccountDialogShell
      open={open}
      title="Weight unit"
      description="Workouts are stored consistently; this controls how weights are shown and entered."
      submitLabel="Save"
      onClose={onClose}
      onSubmit={(e) => void handleSubmit(e)}
      submitError={submitError}
      isSubmitting={isSubmitting}
      canSubmit={isDirty}
    >
      <FormControl>
        <FormLabel id="weight-unit-label">Display and enter weights in</FormLabel>
        <RadioGroup
          aria-labelledby="weight-unit-label"
          value={unit}
          onChange={(_e, value) => setUnit(value as WeightUnit)}
        >
          <FormControlLabel value="lb" control={<Radio />} label="Pounds (lb)" />
          <FormControlLabel value="kg" control={<Radio />} label="Kilograms (kg)" />
        </RadioGroup>
      </FormControl>
    </AccountDialogShell>
  );
}