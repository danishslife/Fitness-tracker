import { useMemo, useState } from "react";
import type { WorkoutSet } from "../types/workoutSet";
import type { Exercise } from "../types/exercise";
import type { WorkoutMetaData } from "../types/workoutMetaData";
import {
  UpsertSetDialog,
  type UpsertSetDialogMode,
} from "../components/UpsertSetDialog";
import { UseTemplateDialog } from "./UseTemplateDialog";
import { SaveAsTemplateDialog } from "./SaveAsTemplateDialog";
import Box from "@mui/material/Box";
import CardContent from "@mui/material/CardContent";
import Accordion from "@mui/material/Accordion";
import AccordionDetails from "@mui/material/AccordionDetails";
import AccordionSummary from "@mui/material/AccordionSummary";
import Stack from "@mui/material/Stack";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import Typography from "@mui/material/Typography";
import { SetTable } from "./SetTable";
import AddIcon from "@mui/icons-material/Add";
import Button from "@mui/material/Button";
import PlaylistAddIcon from "@mui/icons-material/PlaylistAdd";

interface WorkoutCardProps {
  onSaveFailure: (error: string) => void;
  onEditSuccess: () => void;
  onDeleteSuccess: () => void;
  onSaveSuccess: () => void;
  onTemplateActionSuccess: () => void;
  workoutSets: WorkoutSet[];
  selectedDate: Date;
  workoutMetaData: WorkoutMetaData | null;
  showSaveAsTemplate: boolean;
}

export const WorkoutCard = ({
  onSaveFailure,
  onDeleteSuccess,
  onSaveSuccess,
  onTemplateActionSuccess,
  workoutSets,
  selectedDate,
  workoutMetaData,
  showSaveAsTemplate,
}: WorkoutCardProps) => {
  const [mode, setMode] = useState<UpsertSetDialogMode | null>(null);
  const [open, setOpen] = useState(false);
  const [editWorkoutSet, setEditWorkoutSet] = useState<WorkoutSet | null>(null);
  const [editExercise, setEditExercise] = useState<Exercise | null>(null);
  const [useTemplateOpen, setUseTemplateOpen] = useState(false);
  const [saveTemplateOpen, setSaveTemplateOpen] = useState(false);
  const [lastSetForExercise, setLastSetForExercise] = useState<
    WorkoutSet | undefined
  >();

  const groupedByExercise = useMemo((): Record<string, WorkoutSet[]> => {
    return workoutSets.reduce<Record<string, WorkoutSet[]>>((acc, item) => {
      const key = item.exercise?.id;
      if (!key) {
        return acc;
      }
      if (!acc[key]) {
        acc[key] = [];
      }
      acc[key].push(item);
      return acc;
    }, {});
  }, [workoutSets]);

  function handleEdit(item: WorkoutSet) {
    if (!item) {
      return;
    }

    setMode("editSet");
    setEditWorkoutSet(item);
    setOpen(true);
  }

  function handleAddSet(exercise: Exercise) {
    const lastSet = groupedByExercise[exercise.id]?.at(-1);
    setLastSetForExercise(lastSet);
    setMode("addSet");
    setEditExercise(exercise);
    setOpen(true);
  }

  function handleLogWorkout() {
    setMode("log");
    setOpen(true);
  }

  const handleClose = () => {
    setOpen(false);
    setMode(null);
    setEditWorkoutSet(null);
    setEditExercise(null);
    setLastSetForExercise(undefined);
  };

  const [expandedByExerciseId, setExpandedByExerciseId] = useState<
    Record<string, boolean>
  >({});

  const headerActionSx = {
    minHeight: 40,
    boxShadow: 1,
    textTransform: "none" as const,
  };

  const inset = 2;
  const hasBodyContent =
    Object.keys(groupedByExercise).length > 0 || showSaveAsTemplate;

  return (
    <CardContent sx={{ p: 0, "&:last-child": { pb: 0 } }}>
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 2,
          width: "100%",
          px: inset,
          py: inset,
        }}
      >
        <Typography
          variant="h6"
          component="h2"
          sx={{
            fontWeight: 600,
            fontSize: "1.3rem",
            lineHeight: 1.25,
            textAlign: "left",
            flex: "1 1 auto",
            m: 0,
          }}
        >
          My Workouts
        </Typography>
        <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }}>
          <Button
            variant="contained"
            color="primary"
            onClick={() => setUseTemplateOpen(true)}
            startIcon={<PlaylistAddIcon />}
            sx={headerActionSx}
          >
            Use template
          </Button>
          <Button
            variant="contained"
            color="primary"
            onClick={handleLogWorkout}
            aria-label="add workout"
            sx={{ ...headerActionSx, minWidth: 40, px: 1.5 }}
          >
            <AddIcon />
          </Button>
        </Stack>
      </Box>

      {hasBodyContent ? (
        <Box sx={{ px: inset, pb: inset, pt: 0 }}>
          {Object.keys(groupedByExercise).length > 0 &&
            Object.entries(groupedByExercise).map(([exerciseId, sets]) => (
              <Accordion
                key={exerciseId}
                expanded={expandedByExerciseId[exerciseId] ?? false}
                onChange={(_event, isExpanded) => {
                  setExpandedByExerciseId((prev) => ({
                    ...prev,
                    [exerciseId]: isExpanded,
                  }));
                }}
                sx={{
                  width: "100%",
                  "&:first-of-type": { mt: 0 },
                }}
              >
                <AccordionSummary
                  expandIcon={<ExpandMoreIcon />}
                  aria-controls={`${exerciseId}-panel1-content`}
                  id={`${exerciseId}-panel1-header`}
                >
                  <Typography component="div">
                    {sets[0].exercise?.name ?? ""} |{" "}
                    {`${sets.length} ${sets.length > 1 ? "Sets" : "Set"}`} |{" "}
                    {sets[0].exercise?.targetMuscleGroup ?? ""}
                  </Typography>
                </AccordionSummary>
                <AccordionDetails>
                  <SetTable
                    onSaveFailure={onSaveFailure}
                    sets={sets}
                    onEdit={handleEdit}
                    onDeleteSuccess={onDeleteSuccess}
                    onAddSet={handleAddSet}
                  />
                </AccordionDetails>
              </Accordion>
            ))}

          {showSaveAsTemplate && (
            <Box
              sx={{
                mt: Object.keys(groupedByExercise).length > 0 ? 2 : 0,
                display: "flex",
                justifyContent: "center",
              }}
            >
              <Button
                variant="contained"
                color="primary"
                onClick={() => setSaveTemplateOpen(true)}
                sx={headerActionSx}
              >
                Save as template
              </Button>
            </Box>
          )}
        </Box>
      ) : null}

      {mode === "editSet" && editWorkoutSet && (
        <UpsertSetDialog
          onSaveFailure={onSaveFailure}
          onSaveSuccess={onSaveSuccess}
          open={open}
          onClose={handleClose}
          mode="editSet"
          workoutSet={editWorkoutSet}
          selectedDate={selectedDate}
        />
      )}
      {mode === "addSet" && editExercise && (
        <UpsertSetDialog
          onSaveFailure={onSaveFailure}
          onSaveSuccess={onSaveSuccess}
          open={open}
          onClose={handleClose}
          mode="addSet"
          exercise={editExercise}
          selectedDate={selectedDate}
          lastSetForExercise={lastSetForExercise}
        />
      )}
      {mode === "log" && (
        <UpsertSetDialog
          onSaveFailure={onSaveFailure}
          onSaveSuccess={onSaveSuccess}
          open={open}
          onClose={handleClose}
          mode="log"
          selectedDate={selectedDate}
        />
      )}

      <UseTemplateDialog
        open={useTemplateOpen}
        selectedDate={selectedDate}
        hasExistingSets={workoutSets.length > 0}
        onClose={() => setUseTemplateOpen(false)}
        onSuccess={onTemplateActionSuccess}
        onFailure={onSaveFailure}
      />

      <SaveAsTemplateDialog
        open={saveTemplateOpen}
        selectedDate={selectedDate}
        workoutMetaData={workoutMetaData}
        onClose={() => setSaveTemplateOpen(false)}
        onSuccess={onTemplateActionSuccess}
        onFailure={onSaveFailure}
      />
    </CardContent>
  );
};
