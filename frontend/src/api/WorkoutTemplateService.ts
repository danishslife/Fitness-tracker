import type { ApiErrorResponse } from "../types/exercise";
import type { WorkoutSetsResponse } from "../types/workoutSet";
import type {
  ApplyWorkoutTemplateOptions,
  CreateWorkoutTemplateData,
  SaveWorkoutAsTemplateOptions,
  UpdateWorkoutTemplateData,
  WorkoutTemplateResponse,
  WorkoutTemplatesResponse,
} from "../types/workoutTemplate";
import { getWorkoutDayRange } from "./workoutDayRange";
import { authFetch } from "./authFetch";

const baseUrl = `${import.meta.env.VITE_API_URL}/api/workoutTemplate`;

async function parseResponse<T>(res: Response): Promise<T> {
  const data = (await res.json()) as T | ApiErrorResponse;

  if (res.ok) {
    return data as T;
  }

  throw new Error(
    (data as ApiErrorResponse).message || "Request failed",
  );
}

export async function getAllWorkoutTemplates(): Promise<WorkoutTemplatesResponse> {
  const res = await authFetch(`${baseUrl}/`);
  return parseResponse<WorkoutTemplatesResponse>(res);
}

export async function getOneWorkoutTemplate(
  templateId: number,
): Promise<WorkoutTemplateResponse> {
  const res = await authFetch(`${baseUrl}/${templateId}`);
  return parseResponse<WorkoutTemplateResponse>(res);
}

export async function createOneWorkoutTemplate(
  template: CreateWorkoutTemplateData,
): Promise<WorkoutTemplateResponse> {
  const res = await authFetch(`${baseUrl}/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(template),
  });
  return parseResponse<WorkoutTemplateResponse>(res);
}

export async function updateOneWorkoutTemplate(
  templateId: number,
  template: UpdateWorkoutTemplateData,
): Promise<WorkoutTemplateResponse> {
  const res = await authFetch(`${baseUrl}/${templateId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(template),
  });
  return parseResponse<WorkoutTemplateResponse>(res);
}

export async function deleteOneWorkoutTemplate(
  templateId: number,
): Promise<void> {
  const res = await authFetch(`${baseUrl}/${templateId}`, {
    method: "DELETE",
  });

  if (res.ok) {
    return;
  }

  const data = (await res.json()) as ApiErrorResponse;
  throw new Error(data.message || "Request failed");
}

export async function applyWorkoutTemplate(
  templateId: number,
  options: ApplyWorkoutTemplateOptions,
): Promise<WorkoutSetsResponse> {
  const { startDate, endDate, workoutDate, performedAt } = getWorkoutDayRange(
    options.selectedDate,
  );

  const res = await authFetch(`${baseUrl}/${templateId}/apply`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      performedAt,
      startDate,
      endDate,
      workoutDate,
      mode: options.mode,
      ...(options.forceReapply != null
        ? { forceReapply: options.forceReapply }
        : {}),
    }),
  });

  return parseResponse<WorkoutSetsResponse>(res);
}

export async function saveWorkoutDayAsTemplate(
  options: SaveWorkoutAsTemplateOptions,
): Promise<WorkoutTemplateResponse> {
  const { startDate, endDate, workoutDate } = getWorkoutDayRange(
    options.selectedDate,
  );

  const body =
    options.action === "create"
      ? {
          action: "create" as const,
          name: options.name,
          startDate,
          endDate,
          workoutDate,
        }
      : {
          action: "overwrite" as const,
          templateId: options.templateId,
          startDate,
          endDate,
          workoutDate,
        };

  const res = await authFetch(`${baseUrl}/from-workout-day`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  return parseResponse<WorkoutTemplateResponse>(res);
}