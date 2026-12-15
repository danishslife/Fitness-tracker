import type { WorkoutSetSnapshotItem } from "../types/workoutMetaData";
import type { WorkoutSet } from "../types/workoutSet";

export function buildSetsSnapshotFromWorkoutSets(
  sets: WorkoutSet[],
): WorkoutSetSnapshotItem[] {
  const sorted = [...sets].sort((a, b) => {
    const performedDiff =
      new Date(a.performedAt).getTime() - new Date(b.performedAt).getTime();
    if (performedDiff !== 0) {
      return performedDiff;
    }
    if (a.createdAt && b.createdAt) {
      return (
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
    }
    return a.id - b.id;
  });

  return sorted.map((set, index) => ({
    exerciseCatalogId: set.exercise.id,
    sortOrder: index,
    weight: set.weight,
    reps: set.reps,
  }));
}

export function snapshotsEqual(
  a: WorkoutSetSnapshotItem[],
  b: WorkoutSetSnapshotItem[],
): boolean {
  if (a.length !== b.length) {
    return false;
  }
  for (let i = 0; i < a.length; i++) {
    const left = a[i];
    const right = b[i];
    if (
      left.exerciseCatalogId !== right.exerciseCatalogId ||
      left.sortOrder !== right.sortOrder ||
      left.weight !== right.weight ||
      left.reps !== right.reps
    ) {
      return false;
    }
  }
  return true;
}

export function shouldShowSaveAsTemplate(
  workoutSets: WorkoutSet[],
  snapshot: WorkoutSetSnapshotItem[] | null | undefined,
): boolean {
  if (workoutSets.length === 0) {
    return false;
  }
  if (snapshot == null) {
    return true;
  }
  const current = buildSetsSnapshotFromWorkoutSets(workoutSets);
  return !snapshotsEqual(current, snapshot);
}