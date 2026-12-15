import type { WorkoutTemplate } from "./workoutTemplate";

export interface WorkoutSetSnapshotItem {
  exerciseCatalogId: number;
  sortOrder: number;
  weight: number;
  reps: number;
}

export interface WorkoutMetaData {
  id: number;
  workoutDate: string;
  setsSnapshot: WorkoutSetSnapshotItem[];
  startTime: string | null;
  createdAt: string;
  updatedAt: string;
  appliedTemplate: Pick<WorkoutTemplate, "id" | "name"> | null;
}

export interface WorkoutMetaDataResponse {
  workoutMetaData: WorkoutMetaData | null;
}