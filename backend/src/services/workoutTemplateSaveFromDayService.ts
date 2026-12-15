import { Between, QueryFailedError, type EntityManager } from "typeorm";
import AppDataSource from "../data-source";
import { WorkoutSet } from "../entities/WorkoutSet";
import { WorkoutTemplate } from "../entities/WorkoutTemplate";
import { WorkoutTemplateSet } from "../entities/WorkoutTemplateSet";
import {
  buildSetsSnapshot,
  refreshSnapshotForDayIfExists,
} from "./workoutMetaDataService";
import { WorkoutTemplateNotFoundError } from "./workoutTemplateApplyService";
import { normalizeTemplateName } from "../utils/normalizeTemplateName";

export class NoWorkoutSetsForDayError extends Error {
  constructor() {
    super("No workout sets on this day to save");
    this.name = "NoWorkoutSetsForDayError";
  }
}

export class TemplateNameConflictError extends Error {
  constructor() {
    super("You already have a template with this name");
    this.name = "TemplateNameConflictError";
  }
}

export type SaveWorkoutDayToTemplateParams = {
  userId: number;
  startDate: string;
  endDate: string;
  workoutDate: string;
} & (
  | { action: "create"; name: string }
  | { action: "overwrite"; templateId: number }
);

async function loadDaySets(
  manager: EntityManager,
  userId: number,
  startDate: string,
  endDate: string,
): Promise<WorkoutSet[]> {
  return manager.getRepository(WorkoutSet).find({
    where: {
      user: { id: userId },
      performedAt: Between(new Date(startDate), new Date(endDate)),
    },
    relations: { exercise: true },
    order: { performedAt: "ASC", createdAt: "ASC" },
  });
}

function daySetsToTemplateRows(
  daySets: WorkoutSet[],
): Pick<WorkoutTemplateSet, "weight" | "reps" | "sortOrder" | "exercise">[] {
  const snapshot = buildSetsSnapshot(daySets);
  const exerciseByCatalogId = new Map(
    daySets.map((set) => [set.exercise.id, set.exercise]),
  );

  return snapshot.map((item) => ({
    weight: item.weight,
    reps: item.reps,
    sortOrder: item.sortOrder,
    exercise: exerciseByCatalogId.get(item.exerciseCatalogId)!,
  }));
}

async function replaceTemplateSets(
  manager: EntityManager,
  templateId: number,
  rows: ReturnType<typeof daySetsToTemplateRows>,
): Promise<void> {
  const setRepo = manager.getRepository(WorkoutTemplateSet);
  const existing = await setRepo.find({
    where: { workoutTemplate: { id: templateId } },
  });
  if (existing.length > 0) {
    await setRepo.remove(existing);
  }

  const entities = rows.map((row) =>
    setRepo.create({
      weight: row.weight,
      reps: row.reps,
      sortOrder: row.sortOrder,
      workoutTemplate: { id: templateId },
      exercise: row.exercise,
    }),
  );
  await setRepo.save(entities);
}

export async function saveWorkoutDayToTemplate(
  params: SaveWorkoutDayToTemplateParams,
): Promise<WorkoutTemplate> {
  return AppDataSource.transaction(async (manager) => {
    const daySets = await loadDaySets(
      manager,
      params.userId,
      params.startDate,
      params.endDate,
    );

    if (daySets.length === 0) {
      throw new NoWorkoutSetsForDayError();
    }

    const rows = daySetsToTemplateRows(daySets);
    const templateRepo = manager.getRepository(WorkoutTemplate);

    let template: WorkoutTemplate;

    if (params.action === "create") {
      try {
        template = await templateRepo.save(
          templateRepo.create({
            name: normalizeTemplateName(params.name),
            user: { id: params.userId },
          }),
        );
      } catch (error) {
        if (
          error instanceof QueryFailedError &&
          (error.driverError as { code?: string; constraint?: string }).code ===
            "23505" &&
          (error.driverError as { constraint?: string }).constraint ===
            "UQ_workout_template_user_name"
        ) {
          throw new TemplateNameConflictError();
        }
        throw error;
      }

      await replaceTemplateSets(manager, template.id, rows);
    } else {
      const existing = await templateRepo.findOne({
        where: { id: params.templateId, user: { id: params.userId } },
      });
      if (existing == null) {
        throw new WorkoutTemplateNotFoundError();
      }

      await replaceTemplateSets(manager, existing.id, rows);
      template = existing;
    }

    await refreshSnapshotForDayIfExists(
      manager,
      params.userId,
      params.workoutDate,
      daySets,
    );

    return templateRepo.findOneOrFail({
      where: { id: template.id },
      relations: { workoutTemplateSet: { exercise: true } },
      order: { workoutTemplateSet: { sortOrder: "ASC", id: "ASC" } },
    });
  });
}