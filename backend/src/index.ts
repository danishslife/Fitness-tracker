import "reflect-metadata";
import "dotenv/config";
import express from "express";
import cors from "cors";
import exerciseRouter from "./routes/exercise";
import workoutSetRouter from "./routes/workoutSet";
import authRouter from "./routes/auth";
import workoutTemplateRouter from "./routes/workoutTemplate";
import workoutMetaDataRouter from "./routes/workoutMetaData";
import AppDataSource from "./data-source";

async function main() {
  await AppDataSource.initialize();
  console.log("Connected to Database");

  const app = express();

  app.use(cors());
  app.use(express.json());

  app.use("/api/exercise", exerciseRouter);
  app.use("/api/workoutSet", workoutSetRouter);
  app.use("/api/auth", authRouter);
  app.use("/api/workoutTemplate", workoutTemplateRouter);
  app.use("/api/workoutMetaData", workoutMetaDataRouter);

  const port = process.env.PORT || 3000;
  app.listen(port, () => console.log(`Listening on port ${port}`));
}

main().catch((error) => {
  console.error("Failed to start", error);
  process.exit(1);
});
