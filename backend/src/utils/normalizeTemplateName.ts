import { z } from "zod";

export function normalizeTemplateName(name: string): string {
  return name.trim().toLowerCase();
}

/** Trim + lowercase before persist; used in Zod so API bodies are normalized. */
export const templateNameSchema = z
  .string()
  .trim()
  .min(1, "Name is required")
  .transform(normalizeTemplateName);