import { useCallback, useEffect, useMemo, useState } from "react";
import CircularProgress from "@mui/material/CircularProgress";
import Alert from "@mui/material/Alert";
import { getAllWorkoutSets } from "../api/WorkoutSetService";
import { getWorkoutMetaDataForDate } from "../api/WorkoutMetaDataService";
import type { WorkoutSet } from "../types/workoutSet";
import type { WorkoutMetaData } from "../types/workoutMetaData";
import { WorkoutCard } from "../components/WorkoutCard";
import { WorkoutDatePicker } from "../components/WorkoutDatePicker";
import { shouldShowSaveAsTemplate } from "../utils/workoutSnapshot";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import { useUser } from "../auth/useUser";

export const HomePage = () => {
  const { user } = useUser();
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<WorkoutSet[]>([]);
  const [workoutMetaData, setWorkoutMetaData] = useState<WorkoutMetaData | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());

  const refreshDay = useCallback(async () => {
    try {
      const [{ workoutSets }, metaResponse] = await Promise.all([
        getAllWorkoutSets(selectedDate),
        getWorkoutMetaDataForDate(selectedDate),
      ]);
      setData(workoutSets);
      setWorkoutMetaData(metaResponse.workoutMetaData);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    void Promise.all([
      getAllWorkoutSets(selectedDate),
      getWorkoutMetaDataForDate(selectedDate),
    ]).then(
      ([{ workoutSets }, metaResponse]) => {
        if (cancelled) {
          return;
        }
        setData(workoutSets);
        setWorkoutMetaData(metaResponse.workoutMetaData);
        setError(null);
        setLoading(false);
      },
      (err: unknown) => {
        if (cancelled) {
          return;
        }
        setError(err instanceof Error ? err.message : "Unknown error");
        setLoading(false);
      },
    );

    return () => {
      cancelled = true;
    };
  }, [selectedDate, user?.weightUnit]);

  const handleDateSelect = useCallback((date: Date) => {
    setSelectedDate(date);
    setLoading(true);
  }, []);

  const handleFailure = useCallback((message: string) => {
    setError(message);
  }, []);

  const showSaveAsTemplate = useMemo(
    () =>
      shouldShowSaveAsTemplate(data, workoutMetaData?.setsSnapshot ?? null),
    [data, workoutMetaData],
  );

  return (
    <Box
      sx={{
        pt: 12,
        mt: 2,
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-end",
        width: "100%",
      }}
    >
      <Box
        sx={{
          mb: 1,
          display: "flex",
          justifyContent: "flex-end",
          alignItems: "center",
          width: "100%",
        }}
      >
        <WorkoutDatePicker
          selectedDate={selectedDate}
          onDateSelect={handleDateSelect}
        />
      </Box>

      <Card variant="outlined" sx={{ width: "100%" }}>
        {loading && <CircularProgress />}
        {error && <Alert severity="error">{error}</Alert>}
        {!loading && (
          <WorkoutCard
            onSaveFailure={handleFailure}
            onEditSuccess={() => void refreshDay()}
            onDeleteSuccess={() => void refreshDay()}
            onSaveSuccess={() => void refreshDay()}
            onTemplateActionSuccess={() => void refreshDay()}
            workoutSets={data}
            selectedDate={selectedDate}
            workoutMetaData={workoutMetaData}
            showSaveAsTemplate={showSaveAsTemplate}
          />
        )}
      </Card>
    </Box>
  );
};

export default HomePage;