import type { EntityManager } from "typeorm";
import AppDataSource from "../data-source";
import type { WorkoutSetSnapshotItem } from "../entities/WorkoutMetaData";
import { WorkoutMetaData } from "../entities/WorkoutMetaData";
import type { WorkoutSet } from "../entities/WorkoutSet";

export function workoutMetaDataRepository() {
  return AppDataSource.getRepository(WorkoutMetaData);
}

function sortSetsForSnapshot(sets: WorkoutSet[]): WorkoutSet[] {
  return [...sets].sort((a, b) => {
    const performedDiff =
      a.performedAt.getTime() - b.performedAt.getTime();
    if (performedDiff !== 0) {
      return performedDiff;
    }
    return a.createdAt.getTime() - b.createdAt.getTime();
  });
}

/**
 * Canonical snapshot for workout_meta_data.sets_snapshot (Save as template diff).
 * Expects each set to have `exercise` loaded (for catalog id).
 */
export function buildSetsSnapshot(sets: WorkoutSet[]): WorkoutSetSnapshotItem[] {
  return sortSetsForSnapshot(sets).map((set, index) => ({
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
    const left = a[i]!;
    const right = b[i]!;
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

export async function refreshSnapshotForDayIfExists(
  manager: EntityManager,
  userId: number,
  workoutDate: string,
  sets: WorkoutSet[],
): Promise<void> {
  const repo = manager.getRepository(WorkoutMetaData);
  const row = await repo.findOne({
    where: { user: { id: userId }, workoutDate },
  });
  if (row == null) {
    return;
  }
  row.setsSnapshot = buildSetsSnapshot(sets);
  await repo.save(row);
}

export async function upsertWorkoutMetaDataForDay(
  manager: EntityManager,
  params: {
    userId: number;
    workoutDate: string;
    appliedTemplateId: number;
    setsSnapshot: WorkoutSetSnapshotItem[];
  },
): Promise<WorkoutMetaData> {
  const repo = manager.getRepository(WorkoutMetaData);
  const existing = await repo.findOne({
    where: { user: { id: params.userId }, workoutDate: params.workoutDate },
  });

  if (existing != null) {
    existing.setsSnapshot = params.setsSnapshot;
    existing.appliedTemplate = { id: params.appliedTemplateId } as NonNullable<
      WorkoutMetaData["appliedTemplate"]
    >;
    return repo.save(existing);
  }

  return repo.save(
    repo.create({
      workoutDate: params.workoutDate,
      setsSnapshot: params.setsSnapshot,
      startTime: null,
      user: { id: params.userId },
      appliedTemplate: { id: params.appliedTemplateId },
    }),
  );
}