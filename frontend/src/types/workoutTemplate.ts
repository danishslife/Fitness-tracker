import type { Exercise } from "./exercise";

export interface WorkoutTemplateSet {
  id: number;
  weight: number;
  reps: number;
  sortOrder: number;
  exercise: Exercise;
}

export interface WorkoutTemplate {
  id: number;
  name: string;
  createdAt: string;
  updatedAt: string;
  workoutTemplateSet?: WorkoutTemplateSet[];
}

export type WorkoutTemplateSetInput = {
  exercise: number;
  weight: number;
  reps: number;
  sortOrder: number;
};

export type CreateWorkoutTemplateData = {
  name: string;
  sets: WorkoutTemplateSetInput[];
};

export type UpdateWorkoutTemplateData = CreateWorkoutTemplateData;

export interface WorkoutTemplatesResponse {
  workoutTemplates: WorkoutTemplate[];
}

export interface WorkoutTemplateResponse {
  workoutTemplate: WorkoutTemplate;
}

export type ApplyWorkoutTemplateMode = "merge" | "replace";

export type ApplyWorkoutTemplateOptions = {
  selectedDate: Date;
  mode: ApplyWorkoutTemplateMode;
  forceReapply?: boolean;
};

export type SaveWorkoutAsTemplateCreate = {
  action: "create";
  name: string;
  selectedDate: Date;
};

export type SaveWorkoutAsTemplateOverwrite = {
  action: "overwrite";
  templateId: number;
  selectedDate: Date;
};

export type SaveWorkoutAsTemplateOptions =
  | SaveWorkoutAsTemplateCreate
  | SaveWorkoutAsTemplateOverwrite;