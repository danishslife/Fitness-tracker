export type WorkoutDayRange = {
  workoutDate: string;
  startDate: string;
  endDate: string;
  performedAt: string;
};

export function getWorkoutDayRange(selectedDate: Date): WorkoutDayRange {
  const startOfDay = new Date(selectedDate);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(selectedDate);
  endOfDay.setHours(23, 59, 59, 999);

  const y = selectedDate.getFullYear();
  const m = String(selectedDate.getMonth() + 1).padStart(2, "0");
  const d = String(selectedDate.getDate()).padStart(2, "0");

  return {
    workoutDate: `${y}-${m}-${d}`,
    startDate: startOfDay.toISOString(),
    endDate: endOfDay.toISOString(),
    performedAt: selectedDate.toISOString(),
  };
}