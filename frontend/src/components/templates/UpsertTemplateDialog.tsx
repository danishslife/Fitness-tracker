import { useCallback, useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Autocomplete from "@mui/material/Autocomplete";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import DeleteIcon from "@mui/icons-material/Delete";
import AddIcon from "@mui/icons-material/Add";
import { getAllExercises } from "../../api/ExerciseService";
import {
  createOneWorkoutTemplate,
  getOneWorkoutTemplate,
  updateOneWorkoutTemplate,
} from "../../api/WorkoutTemplateService";
import type { Exercise } from "../../types/exercise";
import type { WorkoutTemplateSetInput } from "../../types/workoutTemplate";
import { useUser } from "../../auth/useUser";
import { normalizeWeightUnit, weightFieldLabel } from "../../utils/weightLabel";

type TemplateRow = {
  key: string;
  exercise: Exercise | null;
  weight: string;
  reps: string;
};

type UpsertTemplateDialogProps = {
  open: boolean;
  mode: "create" | "edit";
  templateId?: number;
  onClose: () => void;
  onSuccess: () => void;
};

const emptyRow = (): TemplateRow => ({
  key: crypto.randomUUID(),
  exercise: null,
  weight: "",
  reps: "",
});

const hideNumberSpinnersSx = {
  "& input::-webkit-outer-spin-button, & input::-webkit-inner-spin-button": {
    WebkitAppearance: "none",
    margin: 0,
  },
  "& input[type=number]": {
    MozAppearance: "textfield",
  },
} as const;

export function UpsertTemplateDialog({
  open,
  mode,
  templateId,
  onClose,
  onSuccess,
}: UpsertTemplateDialogProps) {
  const { user } = useUser();
  const weightLabel = weightFieldLabel(normalizeWeightUnit(user?.weightUnit));
  const [name, setName] = useState("");
  const [rows, setRows] = useState<TemplateRow[]>([emptyRow()]);
  const [exerciseOptions, setExerciseOptions] = useState<Exercise[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(false);

  const resetForm = useCallback(() => {
    setName("");
    setRows([emptyRow()]);
    setLoadError(null);
    setSubmitError(null);
  }, []);

  useEffect(() => {
    if (!open) {
      return;
    }

    let cancelled = false;

    const load = async () => {
      setInitializing(true);
      setLoadError(null);
      try {
        const { exercises } = await getAllExercises();
        if (cancelled) {
          return;
        }
        setExerciseOptions(exercises);

        if (mode === "create") {
          resetForm();
          return;
        }

        if (templateId == null) {
          setLoadError("Missing template id");
          return;
        }

        const { workoutTemplate } = await getOneWorkoutTemplate(templateId);
        if (cancelled) {
          return;
        }
        setName(workoutTemplate.name);
        const templateSets = workoutTemplate.workoutTemplateSet ?? [];
        setRows(
          templateSets.length > 0
            ? templateSets.map((set) => ({
                key: String(set.id),
                exercise: set.exercise,
                weight: String(set.weight),
                reps: String(set.reps),
              }))
            : [emptyRow()],
        );
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : "Failed to load");
        }
      } finally {
        if (!cancelled) {
          setInitializing(false);
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [open, mode, templateId, resetForm]);

  const buildPayload = (): { name: string; sets: WorkoutTemplateSetInput[] } | null => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      setSubmitError("Name is required");
      return null;
    }

    const sets: WorkoutTemplateSetInput[] = [];
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      if (!row.exercise) {
        setSubmitError(`Row ${i + 1}: pick an exercise`);
        return null;
      }
      const weight = Number(row.weight);
      const reps = Number(row.reps);
      if (!(weight > 0)) {
        setSubmitError(`Row ${i + 1}: weight must be greater than 0`);
        return null;
      }
      if (!(reps > 0)) {
        setSubmitError(`Row ${i + 1}: reps must be greater than 0`);
        return null;
      }
      sets.push({
        exercise: row.exercise.id,
        weight,
        reps,
        sortOrder: i,
      });
    }

    if (sets.length === 0) {
      setSubmitError("Add at least one set");
      return null;
    }

    return { name: trimmedName, sets };
  };

  const handleSubmit = async () => {
    setSubmitError(null);
    const payload = buildPayload();
    if (!payload) {
      return;
    }

    setLoading(true);
    try {
      if (mode === "create") {
        await createOneWorkoutTemplate(payload);
      } else if (templateId != null) {
        await updateOneWorkoutTemplate(templateId, payload);
      }
      onSuccess();
      onClose();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        {mode === "create" ? "New template" : "Edit template"}
        <IconButton aria-label="close" onClick={onClose} disabled={loading}>
          ✕
        </IconButton>
      </DialogTitle>
      <DialogContent>
        {loadError ? (
          <Alert severity="error" sx={{ mb: 1 }}>
            {loadError}
          </Alert>
        ) : null}
        {submitError ? (
          <Alert severity="error" sx={{ mb: 1 }}>
            {submitError}
          </Alert>
        ) : null}
        {initializing ? (
          <Typography color="text.secondary">Loading…</Typography>
        ) : (
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField
              label="Template name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              fullWidth
              disabled={loading}
            />
            <Typography variant="subtitle2">Sets</Typography>
            {rows.map((row, index) => (
              <Stack
                key={row.key}
                direction={{ xs: "column", sm: "row" }}
                spacing={1}
                sx={{ alignItems: { sm: "center" } }}
              >
                <Autocomplete
                  sx={{ flex: 2, minWidth: 180 }}
                  options={exerciseOptions}
                  value={row.exercise}
                  onChange={(_e, value) => {
                    setRows((prev) =>
                      prev.map((r) =>
                        r.key === row.key ? { ...r, exercise: value } : r,
                      ),
                    );
                  }}
                  getOptionLabel={(o) => o.name}
                  isOptionEqualToValue={(a, b) => a.id === b.id}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label={`Exercise ${index + 1}`}
                      size="small"
                    />
                  )}
                  disabled={loading}
                />
                <TextField
                  label={weightLabel}
                  type="number"
                  size="small"
                  sx={{ flex: 1, ...hideNumberSpinnersSx }}
                  value={row.weight}
                  onChange={(e) =>
                    setRows((prev) =>
                      prev.map((r) =>
                        r.key === row.key ? { ...r, weight: e.target.value } : r,
                      ),
                    )
                  }
                  disabled={loading}
                />
                <TextField
                  label="Reps"
                  type="number"
                  size="small"
                  sx={{ flex: 1, ...hideNumberSpinnersSx }}
                  value={row.reps}
                  onChange={(e) =>
                    setRows((prev) =>
                      prev.map((r) =>
                        r.key === row.key ? { ...r, reps: e.target.value } : r,
                      ),
                    )
                  }
                  disabled={loading}
                />
                <IconButton
                  aria-label="remove set"
                  onClick={() =>
                    setRows((prev) =>
                      prev.length <= 1
                        ? prev
                        : prev.filter((r) => r.key !== row.key),
                    )
                  }
                  disabled={loading || rows.length <= 1}
                >
                  <DeleteIcon />
                </IconButton>
              </Stack>
            ))}
            <Button
              startIcon={<AddIcon />}
              onClick={() => setRows((prev) => [...prev, emptyRow()])}
              disabled={loading}
              sx={{ alignSelf: "flex-start" }}
            >
              Add set
            </Button>
          </Stack>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button
          variant="contained"
          onClick={() => void handleSubmit()}
          disabled={loading || initializing}
        >
          Save
        </Button>
      </DialogActions>
    </Dialog>
  );
}