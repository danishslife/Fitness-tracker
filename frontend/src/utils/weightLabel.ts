export type WeightUnit = "lb" | "kg";

export function weightColumnLabel(unit: WeightUnit): string {
  return unit === "kg" ? "Weight (kg)" : "Weight (lb)";
}

export function weightFieldLabel(unit: WeightUnit): string {
  return unit === "kg" ? "Weight (kg)" : "Weight (lb)";
}

export function normalizeWeightUnit(value: string | undefined): WeightUnit {
  return value === "kg" ? "kg" : "lb";
}