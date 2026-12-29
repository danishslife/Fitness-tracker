import express from "express";
import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { In, QueryFailedError } from "typeorm";
import AppDataSource from "../data-source";
import { requireAuth } from "../middlewares/requireAuth";
import { validateBody } from "../middlewares/schemaValidator";
import type { User } from "../entities/User";
import { Exercise } from "../entities/Exercise";
import { WorkoutTemplate } from "../entities/WorkoutTemplate";
import { WorkoutTemplateSet } from "../entities/WorkoutTemplateSet";
import {
  applyWorkoutTemplate,
  WorkoutTemplateAlreadyAppliedError,
  WorkoutTemplateNotFoundError,
} from "../services/workoutTemplateApplyService";
import {
  saveWorkoutDayToTemplate,
  NoWorkoutSetsForDayError,
  TemplateNameConflictError,
} from "../services/workoutTemplateSaveFromDayService";
import { templateNameSchema } from "../utils/normalizeTemplateName";
import {
  getWeightUnit,
  serializeWorkoutSets,
  serializeWorkoutTemplate,
  userUnitToLb,
} from "../utils/weightConversion";

const router = express.Router();

router.use(requireAuth);

function workoutTemplateRepository() {
  return AppDataSource.getRepository(WorkoutTemplate);
}

async function validateExercise(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const user = res.locals["user"] as User;
    const sets = req.body.sets as { exercise: number }[];

    const exerciseIds = [...new Set(sets.map((set) => set.exercise))];

    const exercises = await AppDataSource.getRepository(Exercise).find({
      where: { id: In(exerciseIds) },
      relations: { user: true },
    });

    if (exercises.length !== exerciseIds.length) {
      res.status(400).json({ message: "Invalid exercise id" });
      return;
    }

    const belongToSomeoneElse = exercises.some(
      (exercise) => exercise.user != null && exercise.user.id !== user.id,
    );

    if (belongToSomeoneElse) {
      res.status(400).json({ message: "Invalid exercise id" });
      return;
    }

    next();
  } catch (error) {
    next(error);
  }
}

const templateSetSchema = z.object({
  exercise: z.number().int().positive("Exercise is required"),
  weight: z.number().positive("Weight must be greater than 0"),
  reps: z.number().positive("Reps must be greater than 0"),
  sortOrder: z.number().int().nonnegative(),
});

const createWorkoutTemplateSchema = z.object({
  name: templateNameSchema,
  sets: z.array(templateSetSchema).min(1, "A set is required"),
});

const updateWorkoutTemplateSchema = createWorkoutTemplateSchema;

const applyWorkoutTemplateSchema = z.object({
  performedAt: z.iso.datetime(),
  startDate: z.iso.datetime(),
  endDate: z.iso.datetime(),
  workoutDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid workout date"),
  mode: z.enum(["merge", "replace"]),
  forceReapply: z.boolean().optional(),
});

const workoutDayRangeSchema = z.object({
  startDate: z.iso.datetime(),
  endDate: z.iso.datetime(),
  workoutDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid workout date"),
});

const saveFromWorkoutDaySchema = z.discriminatedUnion("action", [
  workoutDayRangeSchema.extend({
    action: z.literal("create"),
    name: templateNameSchema,
  }),
  workoutDayRangeSchema.extend({
    action: z.literal("overwrite"),
    templateId: z.number().int().positive(),
  }),
]);

router.get("/", async (req: Request, res: Response) => {
  try {
    const user = res.locals["user"] as User;

    const workoutTemplates = await workoutTemplateRepository().find({
      where: { user: { id: user.id } },
      order: { name: "ASC" },
    });

    res.json({ workoutTemplates });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Couldn't fetch Template";
    res.status(500).json({ message });
  }
});

router.post(
  "/from-workout-day",
  validateBody(saveFromWorkoutDaySchema),
  async (req: Request, res: Response) => {
    const user = res.locals["user"] as User;
    const body = req.body as z.infer<typeof saveFromWorkoutDaySchema>;

    try {
      const params =
        body.action === "create"
          ? {
              userId: user.id,
              startDate: body.startDate,
              endDate: body.endDate,
              workoutDate: body.workoutDate,
              action: "create" as const,
              name: body.name,
            }
          : {
              userId: user.id,
              startDate: body.startDate,
              endDate: body.endDate,
              workoutDate: body.workoutDate,
              action: "overwrite" as const,
              templateId: body.templateId,
            };

      const workoutTemplate = await saveWorkoutDayToTemplate(params);
      const unit = getWeightUnit(user);
      const withSets = await workoutTemplateRepository().findOne({
        where: { id: workoutTemplate.id },
        relations: { workoutTemplateSet: { exercise: true } },
        order: { workoutTemplateSet: { sortOrder: "ASC", id: "ASC" } },
      });
      res.status(200).json({
        workoutTemplate:
          withSets != null
            ? serializeWorkoutTemplate(withSets, unit)
            : workoutTemplate,
      });
    } catch (error) {
      if (error instanceof NoWorkoutSetsForDayError) {
        res.status(400).json({ message: error.message });
        return;
      }
      if (error instanceof WorkoutTemplateNotFoundError) {
        res.status(404).json({ message: error.message });
        return;
      }
      if (error instanceof TemplateNameConflictError) {
        res.status(409).json({ message: error.message });
        return;
      }

      console.error(error);
      res.status(500).json({ message: "Failed to save workout as template" });
    }
  },
);

router.post(
  "/:id/apply",
  validateBody(applyWorkoutTemplateSchema),
  async (req: Request, res: Response) => {
    const user = res.locals["user"] as User;
    const templateId = Number(req.params["id"]);

    if (!Number.isInteger(templateId) || templateId < 1) {
      res.status(400).json({ message: "Invalid Workout Template" });
      return;
    }

    try {
      const workoutSets = await applyWorkoutTemplate({
        templateId,
        userId: user.id,
        performedAt: req.body.performedAt,
        startDate: req.body.startDate,
        endDate: req.body.endDate,
        workoutDate: req.body.workoutDate,
        mode: req.body.mode,
        forceReapply: req.body.forceReapply,
      });

      const unit = getWeightUnit(user);
      res.status(200).json({
        workoutSets: serializeWorkoutSets(workoutSets, unit),
      });
    } catch (error) {
      if (error instanceof WorkoutTemplateNotFoundError) {
        res.status(404).json({ message: error.message });
        return;
      }
      if (error instanceof WorkoutTemplateAlreadyAppliedError) {
        res.status(409).json({ message: error.message });
        return;
      }

      console.error(error);
      res.status(500).json({ message: "Failed to apply workout template" });
    }
  },
);

router.get("/:id", async (req: Request, res: Response) => {
  const id = Number(req.params["id"]);
  const user = res.locals["user"] as User;

  try {
    if (!Number.isInteger(id) || id < 1) {
      res.status(400).json({ message: "Invalid Workout Template" });
      return;
    }

    const workoutTemplate = await workoutTemplateRepository().findOne({
      where: { id, user: { id: user.id } },
      relations: {
        workoutTemplateSet: {
          exercise: true,
        },
      },
      order: {
        workoutTemplateSet: {
          sortOrder: "ASC",
        },
      },
    });

    if (workoutTemplate == null) {
      res.status(404).json({ message: "Workout template not found" });
      return;
    }

    const unit = getWeightUnit(user);
    res.status(200).json({
      workoutTemplate: serializeWorkoutTemplate(workoutTemplate, unit),
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Couldn't fetch Template";
    res.status(500).json({ message });
  }
});

router.post(
  "/",
  validateBody(createWorkoutTemplateSchema),
  validateExercise,
  async (req: Request, res: Response) => {
    const user = res.locals["user"] as User;
    const unit = getWeightUnit(user);
    const sets = req.body.sets as {
      exercise: number;
      weight: number;
      reps: number;
      sortOrder: number;
    }[];

    try {
      const created = await AppDataSource.transaction(async (manager) => {
        const templateRepository = manager.getRepository(WorkoutTemplate);
        const setRepository = manager.getRepository(WorkoutTemplateSet);

        const savedTemplate = await templateRepository.save(
          templateRepository.create({
            name: req.body.name,
            user: { id: user.id },
          }),
        );

        const setEntities = sets.map((set) =>
          setRepository.create({
            weight: userUnitToLb(set.weight, unit),
            reps: set.reps,
            sortOrder: set.sortOrder,
            workoutTemplate: { id: savedTemplate.id },
            exercise: { id: set.exercise },
          }),
        );

        await setRepository.save(setEntities);

        return templateRepository.findOneOrFail({
          where: { id: savedTemplate.id },
          relations: { workoutTemplateSet: { exercise: true } },
          order: { workoutTemplateSet: { sortOrder: "ASC", id: "ASC" } },
        });
      });

      res.status(201).json({
        workoutTemplate: serializeWorkoutTemplate(created, unit),
      });
    } catch (error) {
      if (error instanceof QueryFailedError) {
        const driverError = error.driverError as {
          code?: string;
          constraint?: string;
        };

        if (
          driverError.code === "23505" &&
          driverError.constraint === "UQ_workout_template_user_name"
        ) {
          res
            .status(409)
            .json({ message: "You already have a template with this name" });
          return;
        }
      }

      console.error(error);
      res.status(500).json({ message: "Failed to create workout template" });
    }
  },
);

router.put(
  "/:id",
  validateBody(updateWorkoutTemplateSchema),
  validateExercise,
  async (req: Request, res: Response) => {
    const user = res.locals["user"] as User;
    const unit = getWeightUnit(user);
    const templateId = Number(req.params["id"]);
    const sets = req.body.sets as {
      exercise: number;
      weight: number;
      reps: number;
      sortOrder: number;
    }[];

    if (!Number.isInteger(templateId) || templateId < 1) {
      res.status(400).json({ message: "Invalid Workout Template" });
      return;
    }

    const userTemplate = await workoutTemplateRepository().findOne({
      where: { id: templateId, user: { id: user.id } },
    });

    if (!userTemplate) {
      res.status(404).json({ message: "Template not found" });
      return;
    }

    try {
      const updated = await AppDataSource.transaction(async (manager) => {
        const templateRepo = manager.getRepository(WorkoutTemplate);
        const setRepo = manager.getRepository(WorkoutTemplateSet);

        templateRepo.update({ id: templateId }, { name: req.body.name });

        const oldSets = await setRepo.find({
          where: { workoutTemplate: { id: templateId } },
        });

        await setRepo.remove(oldSets);

        const newSets = sets.map((set) =>
          setRepo.create({
            weight: userUnitToLb(set.weight, unit),
            reps: set.reps,
            sortOrder: set.sortOrder,
            workoutTemplate: { id: templateId },
            exercise: { id: set.exercise },
          }),
        );
        await setRepo.save(newSets);

        return templateRepo.findOneOrFail({
          where: { id: templateId },
          relations: { workoutTemplateSet: { exercise: true } },
          order: { workoutTemplateSet: { sortOrder: "ASC", id: "ASC" } },
        });
      });

      res.status(200).json({
        workoutTemplate: serializeWorkoutTemplate(updated, unit),
      });
    } catch (error) {
      if (error instanceof QueryFailedError) {
        const driverError = error.driverError as {
          code?: string;
          constraint?: string;
        };

        if (
          driverError.code === "23505" &&
          driverError.constraint === "UQ_workout_template_user_name"
        ) {
          res
            .status(409)
            .json({ message: "You already have a template with this name" });
          return;
        }
      }

      console.error(error);
      res.status(500).json({ message: "Failed to update workout template" });
    }
  },
);

router.delete("/:id", async (req: Request, res: Response) => {
  const user = res.locals["user"] as User;
  const templateId = Number(req.params["id"]);

  if (!Number.isInteger(templateId) || templateId < 1) {
    res.status(400).json({ message: "Invalid Workout Template" });
    return;
  }

  const userTemplate = await workoutTemplateRepository().findOne({
    where: { id: templateId, user: { id: user.id } },
  });

  if (!userTemplate) {
    res.status(404).json({ message: "Template not found" });
    return;
  }

  try {
    await workoutTemplateRepository().remove(userTemplate);

    res.status(204).send();
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to delete workout template" });
  }
});

export default router;
