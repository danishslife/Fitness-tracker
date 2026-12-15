import { Between, type EntityManager } from "typeorm";
import AppDataSource from "../data-source";
import { WorkoutSet } from "../entities/WorkoutSet";
import { WorkoutTemplate } from "../entities/WorkoutTemplate";
import {
  buildSetsSnapshot,
  snapshotsEqual,
  upsertWorkoutMetaDataForDay,
  workoutMetaDataRepository,
} from "./workoutMetaDataService";

export class WorkoutTemplateNotFoundError extends Error {
  constructor() {
    super("Workout template not found");
    this.name = "WorkoutTemplateNotFoundError";
  }
}

export class WorkoutTemplateAlreadyAppliedError extends Error {
  constructor() {
    super(
      "This template is already applied for this day with no changes. Send forceReapply: true to apply again.",
    );
    this.name = "WorkoutTemplateAlreadyAppliedError";
  }
}

export type ApplyWorkoutTemplateParams = {
  templateId: number;
  userId: number;
  performedAt: string;
  startDate: string;
  endDate: string;
  workoutDate: string;
  mode: "merge" | "replace";
  forceReapply?: boolean;
};

async function findSetsForDay(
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

export async function applyWorkoutTemplate(
  params: ApplyWorkoutTemplateParams,
): Promise<WorkoutSet[]> {
  const template = await AppDataSource.getRepository(WorkoutTemplate).findOne({
    where: { id: params.templateId, user: { id: params.userId } },
    relations: {
      workoutTemplateSet: { exercise: true },
    },
    order: { workoutTemplateSet: { sortOrder: "ASC", id: "ASC" } },
  });

  if (template == null) {
    throw new WorkoutTemplateNotFoundError();
  }

  if (!params.forceReapply) {
    const meta = await workoutMetaDataRepository().findOne({
      where: {
        user: { id: params.userId },
        workoutDate: params.workoutDate,
        appliedTemplate: { id: params.templateId },
      },
    });

    if (meta != null) {
      const currentSets = await findSetsForDay(
        AppDataSource.manager,
        params.userId,
        params.startDate,
        params.endDate,
      );
      if (
        snapshotsEqual(buildSetsSnapshot(currentSets), meta.setsSnapshot)
      ) {
        throw new WorkoutTemplateAlreadyAppliedError();
      }
    }
  }

  const performedAt = new Date(params.performedAt);
  const templateRows = [...template.workoutTemplateSet].sort(
    (a, b) => a.sortOrder - b.sortOrder || a.id - b.id,
  );

  return AppDataSource.transaction(async (manager) => {
    const setRepo = manager.getRepository(WorkoutSet);

    if (params.mode === "replace") {
      const existing = await setRepo.find({
        where: {
          user: { id: params.userId },
          performedAt: Between(
            new Date(params.startDate),
            new Date(params.endDate),
          ),
        },
      });
      if (existing.length > 0) {
        await setRepo.remove(existing);
      }
    }

    const newSets = templateRows.map((row) =>
      setRepo.create({
        weight: row.weight,
        reps: row.reps,
        performedAt,
        user: { id: params.userId },
        exercise: { id: row.exercise.id },
      }),
    );

    if (newSets.length > 0) {
      await setRepo.save(newSets);
    }

    const daySets = await findSetsForDay(
      manager,
      params.userId,
      params.startDate,
      params.endDate,
    );

    const snapshot = buildSetsSnapshot(daySets);
    await upsertWorkoutMetaDataForDay(manager, {
      userId: params.userId,
      workoutDate: params.workoutDate,
      appliedTemplateId: template.id,
      setsSnapshot: snapshot,
    });

    return daySets;
  });
}