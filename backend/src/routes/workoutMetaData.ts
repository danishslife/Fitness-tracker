import express from "express";
import type { Request, Response } from "express";
import { requireAuth } from "../middlewares/requireAuth";
import type { User } from "../entities/User";
import { workoutMetaDataRepository } from "../services/workoutMetaDataService";
import {
  getWeightUnit,
  serializeWorkoutMetaData,
} from "../utils/weightConversion";

const router = express.Router();

router.use(requireAuth);

router.get("/", async (req: Request, res: Response) => {
  const user = res.locals["user"] as User;
  const workoutDate = req.query["workoutDate"];

  if (
    typeof workoutDate !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(workoutDate)
  ) {
    res
      .status(400)
      .json({ message: "workoutDate must be in YYYY-MM-DD format" });
    return;
  }

  try {
    const workoutMetaData = await workoutMetaDataRepository().findOne({
      where: { user: { id: user.id }, workoutDate },
      relations: { appliedTemplate: true },
    });

    const unit = getWeightUnit(user);
    res.status(200).json({
      workoutMetaData:
        workoutMetaData != null
          ? serializeWorkoutMetaData(workoutMetaData, unit)
          : null,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Couldn't fetch workout metadata";
    res.status(500).json({ message });
  }
});

export default router;
