import { useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Typography from "@mui/material/Typography";
import {
  applyWorkoutTemplate,
  getAllWorkoutTemplates,
} from "../api/WorkoutTemplateService";
import type { ApplyWorkoutTemplateMode } from "../types/workoutTemplate";
import type { WorkoutTemplate } from "../types/workoutTemplate";
import { ConfirmDialog } from "./ConfirmDialog";

type UseTemplateDialogProps = {
  open: boolean;
  selectedDate: Date;
  hasExistingSets: boolean;
  onClose: () => void;
  onSuccess: () => void;
  onFailure: (message: string) => void;
};

export function UseTemplateDialog({
  open,
  selectedDate,
  hasExistingSets,
  onClose,
  onSuccess,
  onFailure,
}: UseTemplateDialogProps) {
  const [templates, setTemplates] = useState<WorkoutTemplate[]>([]);
  const [templateId, setTemplateId] = useState<number | "">("");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [applyError, setApplyError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [mergeReplaceOpen, setMergeReplaceOpen] = useState(false);
  const [forceReapplyOpen, setForceReapplyOpen] = useState(false);
  const [pendingMode, setPendingMode] = useState<ApplyWorkoutTemplateMode>("merge");

  useEffect(() => {
    if (!open) {
      setTemplateId("");
      setApplyError(null);
      setLoadError(null);
      return;
    }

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
  }, [open]);

  const runApply = async (
    mode: ApplyWorkoutTemplateMode,
    forceReapply = false,
  ) => {
    if (templateId === "") {
      setApplyError("Choose a template");
      return;
    }

    setLoading(true);
    setApplyError(null);
    setPendingMode(mode);
    try {
      await applyWorkoutTemplate(templateId, {
        selectedDate,
        mode,
        ...(forceReapply ? { forceReapply: true } : {}),
      });
      onSuccess();
      onClose();
      setMergeReplaceOpen(false);
      setForceReapplyOpen(false);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Apply failed";
      if (!forceReapply && message.includes("forceReapply")) {
        setForceReapplyOpen(true);
        return;
      }
      setApplyError(message);
      onFailure(message);
    } finally {
      setLoading(false);
    }
  };

  const handleContinue = () => {
    if (templateId === "") {
      setApplyError("Choose a template");
      return;
    }
    setApplyError(null);
    if (hasExistingSets) {
      setMergeReplaceOpen(true);
    } else {
      void runApply("merge");
    }
  };

  return (
    <>
      <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
        <DialogTitle>Use template</DialogTitle>
        <DialogContent>
          {loadError ? (
            <Alert severity="error" sx={{ mb: 1 }}>
              {loadError}
            </Alert>
          ) : null}
          {applyError && !mergeReplaceOpen && !forceReapplyOpen ? (
            <Alert severity="error" sx={{ mb: 1 }}>
              {applyError}
            </Alert>
          ) : null}
          {templates.length === 0 ? (
            <Typography color="text.secondary">
              No templates yet. Create one under My Templates.
            </Typography>
          ) : (
            <FormControl fullWidth sx={{ mt: 1 }}>
              <InputLabel id="use-template-select-label">Template</InputLabel>
              <Select
                labelId="use-template-select-label"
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
          <Button
            variant="contained"
            onClick={handleContinue}
            disabled={loading || templates.length === 0}
          >
            Continue
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={mergeReplaceOpen}
        onClose={() => !loading && setMergeReplaceOpen(false)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>Existing workout</DialogTitle>
        <DialogContent>
          {applyError ? (
            <Alert severity="error" sx={{ mb: 1 }}>
              {applyError}
            </Alert>
          ) : null}
          <Typography>
            This day already has sets. Merge keeps your work and adds template
            sets. Replace deletes today&apos;s sets and applies the template
            only.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setMergeReplaceOpen(false)} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={() => void runApply("merge")} disabled={loading}>
            Merge
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={() => void runApply("replace")}
            disabled={loading}
          >
            Replace
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={forceReapplyOpen}
        title="Already applied"
        message="This template is already applied for today with no changes. Apply again to duplicate template sets?"
        confirmLabel="Apply again"
        isLoading={loading}
        error={applyError}
        onClose={() => setForceReapplyOpen(false)}
        onConfirm={() => void runApply(pendingMode, true)}
      />
    </>
  );
}