import type { ApiErrorResponse } from "../types/exercise";
import type { WorkoutMetaDataResponse } from "../types/workoutMetaData";
import { getWorkoutDayRange } from "./workoutDayRange";
import { authFetch } from "./authFetch";

async function parseResponse<T>(res: Response): Promise<T> {
  const data = (await res.json()) as T | ApiErrorResponse;

  if (res.ok) {
    return data as T;
  }

  throw new Error(
    (data as ApiErrorResponse).message || "Request failed",
  );
}

export async function getWorkoutMetaDataForDate(
  selectedDate: Date,
): Promise<WorkoutMetaDataResponse> {
  const { workoutDate } = getWorkoutDayRange(selectedDate);
  const res = await authFetch(
    `${import.meta.env.VITE_API_URL}/api/workoutMetaData?workoutDate=${encodeURIComponent(workoutDate)}`,
  );

  return parseResponse<WorkoutMetaDataResponse>(res);
}