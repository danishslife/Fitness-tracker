import type { WorkoutSet } from "../entities/WorkoutSet";
import type { WorkoutTemplate } from "../entities/WorkoutTemplate";
import type { WorkoutMetaData } from "../entities/WorkoutMetaData";
import type { User } from "../entities/User";

export type WeightUnit = "lb" | "kg";

const LB_PER_KG = 2.2046226218;

export function getWeightUnit(user: User): WeightUnit {
  return user.weightUnit === "kg" ? "kg" : "lb";
}

export function lbToUserUnit(weightLb: number, unit: WeightUnit): number {
  if (unit === "lb") {
    return weightLb;
  }
  return Math.round(weightLb / LB_PER_KG);
}

export function userUnitToLb(weight: number, unit: WeightUnit): number {
  if (unit === "lb") {
    return Math.round(weight);
  }
  return Math.round(weight * LB_PER_KG);
}

export function serializeWorkoutSet(set: WorkoutSet, unit: WeightUnit) {
  return {
    id: set.id,
    weight: lbToUserUnit(set.weight, unit),
    reps: set.reps,
    performedAt: set.performedAt,
    createdAt: set.createdAt,
    exercise: set.exercise,
  };
}

export function serializeWorkoutSets(sets: WorkoutSet[], unit: WeightUnit) {
  return sets.map((set) => serializeWorkoutSet(set, unit));
}

export function serializeWorkoutTemplate(
  template: WorkoutTemplate,
  unit: WeightUnit,
) {
  const sets = template.workoutTemplateSet ?? [];
  return {
    id: template.id,
    name: template.name,
    createdAt: template.createdAt,
    updatedAt: template.updatedAt,
    workoutTemplateSet: sets.map((row) => ({
      id: row.id,
      weight: lbToUserUnit(row.weight, unit),
      reps: row.reps,
      sortOrder: row.sortOrder,
      exercise: row.exercise,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    })),
  };
}

export function serializeWorkoutMetaData(
  meta: WorkoutMetaData,
  unit: WeightUnit,
) {
  return {
    id: meta.id,
    workoutDate: meta.workoutDate,
    startTime: meta.startTime,
    setsSnapshot: meta.setsSnapshot.map((item) => ({
      ...item,
      weight: lbToUserUnit(item.weight, unit),
    })),
    appliedTemplate: meta.appliedTemplate,
    createdAt: meta.createdAt,
    updatedAt: meta.updatedAt,
  };
}