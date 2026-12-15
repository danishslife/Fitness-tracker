import { useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import FormControl from "@mui/material/FormControl";
import FormControlLabel from "@mui/material/FormControlLabel";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Radio from "@mui/material/Radio";
import RadioGroup from "@mui/material/RadioGroup";
import Select from "@mui/material/Select";
import TextField from "@mui/material/TextField";
import {
  getAllWorkoutTemplates,
  saveWorkoutDayAsTemplate,
} from "../api/WorkoutTemplateService";
import type { WorkoutMetaData } from "../types/workoutMetaData";
import type { WorkoutTemplate } from "../types/workoutTemplate";

type SaveAsTemplateDialogProps = {
  open: boolean;
  selectedDate: Date;
  workoutMetaData: WorkoutMetaData | null;
  onClose: () => void;
  onSuccess: () => void;
  onFailure: (message: string) => void;
};

export function SaveAsTemplateDialog({
  open,
  selectedDate,
  workoutMetaData,
  onClose,
  onSuccess,
  onFailure,
}: SaveAsTemplateDialogProps) {
  const [action, setAction] = useState<"create" | "overwrite">("create");
  const [name, setName] = useState("");
  const [templates, setTemplates] = useState<WorkoutTemplate[]>([]);
  const [templateId, setTemplateId] = useState<number | "">("");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }

    if (workoutMetaData?.appliedTemplate?.id) {
      setAction("overwrite");
      setTemplateId(workoutMetaData.appliedTemplate.id);
    } else {
      setAction("create");
      setTemplateId("");
    }
    setName("");
    setSubmitError(null);

    let cancelled = false;
    void getAllWorkoutTemplates().then(
      ({ workoutTemplates }) => {
        if (!cancelled) {
          setTemplates(workoutTemplates);
          setLoadError(null);
        }
      },
      (err: unknown) => {
        if (!cancelled) {
          setLoadError(
            err instanceof Error ? err.message : "Failed to load templates",
          );
        }
      },
    );

    return () => {
      cancelled = true;
    };
  }, [open, workoutMetaData]);

  const handleSave = async () => {
    setSubmitError(null);
    setLoading(true);
    try {
      if (action === "create") {
        const trimmed = name.trim();
        if (!trimmed) {
          setSubmitError("Name is required");
          return;
        }
        await saveWorkoutDayAsTemplate({
          action: "create",
          name: trimmed,
          selectedDate,
        });
      } else {
        if (templateId === "") {
          setSubmitError("Choose a template to overwrite");
          return;
        }
        await saveWorkoutDayAsTemplate({
          action: "overwrite",
          templateId,
          selectedDate,
        });
      }
      onSuccess();
      onClose();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Save failed";
      setSubmitError(message);
      onFailure(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>Save as template</DialogTitle>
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
        <FormControl>
          <RadioGroup
            value={action}
            onChange={(e) =>
              setAction(e.target.value as "create" | "overwrite")
            }
          >
            <FormControlLabel
              value="create"
              control={<Radio />}
              label="Create new template"
            />
            <FormControlLabel
              value="overwrite"
              control={<Radio />}
              label="Overwrite existing"
            />
          </RadioGroup>
        </FormControl>
        {action === "create" ? (
          <TextField
            label="Template name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            fullWidth
            sx={{ mt: 1 }}
            disabled={loading}
          />
        ) : (
          <FormControl fullWidth sx={{ mt: 2 }}>
            <InputLabel id="overwrite-template-label">Template</InputLabel>
            <Select
              labelId="overwrite-template-label"
              label="Template"
              value={templateId}
              onChange={(e) => {
                const value = e.target.value;
                setTemplateId(
                  typeof value === "string" && value === ""
                    ? ""
                    : Number(value),
                );
              }}
              disabled={loading}
            >
              {templates.map((t) => (
                <MenuItem key={t.id} value={t.id}>
                  {t.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button variant="contained" onClick={() => void handleSave()} disabled={loading}>
          Save
        </Button>
      </DialogActions>
    </Dialog>
  );
}