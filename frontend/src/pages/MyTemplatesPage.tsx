import { useCallback, useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CircularProgress from "@mui/material/CircularProgress";
import IconButton from "@mui/material/IconButton";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemText from "@mui/material/ListItemText";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import { getAllWorkoutTemplates } from "../api/WorkoutTemplateService";
import { DeleteTemplateDialog } from "../components/templates/DeleteTemplateDialog";
import { UpsertTemplateDialog } from "../components/templates/UpsertTemplateDialog";
import type { WorkoutTemplate } from "../types/workoutTemplate";

export const MyTemplatesPage = () => {
  const [templates, setTemplates] = useState<WorkoutTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [upsertOpen, setUpsertOpen] = useState(false);
  const [upsertMode, setUpsertMode] = useState<"create" | "edit">("create");
  const [editId, setEditId] = useState<number | undefined>(undefined);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<WorkoutTemplate | null>(null);

  const loadTemplates = useCallback(async () => {
    try {
      const { workoutTemplates } = await getAllWorkoutTemplates();
      setTemplates(workoutTemplates);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load templates");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTemplates();
  }, [loadTemplates]);

  const openCreate = () => {
    setUpsertMode("create");
    setEditId(undefined);
    setUpsertOpen(true);
  };

  const openEdit = (template: WorkoutTemplate) => {
    setUpsertMode("edit");
    setEditId(template.id);
    setUpsertOpen(true);
  };

  const openDelete = (template: WorkoutTemplate) => {
    setDeleteTarget(template);
    setDeleteOpen(true);
  };

  return (
    <Box sx={{ pt: 12, mt: 2, width: "100%" }}>
      <Card variant="outlined" sx={{ p: 2 }}>
        <Stack
          direction="row"
          sx={{
            mb: 2,
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <Typography variant="h5" component="h1" sx={{ fontWeight: 700 }}>
            My Templates
          </Typography>
          <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
            New template
          </Button>
        </Stack>

        {loading && <CircularProgress />}
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {!loading && !error && templates.length === 0 && (
          <Typography color="text.secondary">
            No templates yet. Create one to reuse workouts on the calendar.
          </Typography>
        )}

        {!loading && templates.length > 0 && (
          <List>
            {templates.map((template) => (
              <ListItem
                key={template.id}
                secondaryAction={
                  <Stack direction="row">
                    <IconButton
                      edge="end"
                      aria-label="edit"
                      onClick={() => openEdit(template)}
                    >
                      <EditIcon />
                    </IconButton>
                    <IconButton
                      edge="end"
                      aria-label="delete"
                      onClick={() => openDelete(template)}
                    >
                      <DeleteIcon />
                    </IconButton>
                  </Stack>
                }
              >
                <ListItemText primary={template.name} />
              </ListItem>
            ))}
          </List>
        )}
      </Card>

      <UpsertTemplateDialog
        open={upsertOpen}
        mode={upsertMode}
        templateId={editId}
        onClose={() => setUpsertOpen(false)}
        onSuccess={() => void loadTemplates()}
      />

      <DeleteTemplateDialog
        open={deleteOpen}
        templateId={deleteTarget?.id ?? null}
        templateName={deleteTarget?.name ?? ""}
        onClose={() => {
          setDeleteOpen(false);
          setDeleteTarget(null);
        }}
        onSuccess={() => void loadTemplates()}
      />
    </Box>
  );
};

export default MyTemplatesPage;