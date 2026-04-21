import { Router } from "express";
import { config } from "../config/env.js";
import Run from "../models/Run.js";
import { runJavaScheduler } from "../services/javaSchedulerService.js";
import { predictExecutionTimes } from "../services/mlClient.js";
import { collectLiveProcesses } from "../services/windowsProcessCollector.js";
import { generateSyntheticTasks, normalizeTasks } from "../utils/processMapper.js";

const router = Router();

router.get("/synthetic", (req, res) => {
  const count = Number(req.query.count) || 8;
  const tasks = generateSyntheticTasks(count);
  res.json({ tasks });
});

router.get("/live", async (req, res, next) => {
  try {
    const limit = Number(req.query.limit) || 12;
    const tasks = await collectLiveProcesses(limit);
    res.json({ tasks });
  } catch (error) {
    next(error);
  }
});

router.post("/run", async (req, res, next) => {
  try {
    const source = req.body?.source === "live" ? "live" : "manual";

    let baseTasks = Array.isArray(req.body?.tasks) ? req.body.tasks : [];
    if (source === "live" && baseTasks.length === 0) {
      baseTasks = await collectLiveProcesses(12);
    }

    if (!Array.isArray(baseTasks) || baseTasks.length === 0) {
      res.status(400).json({ error: "No tasks provided for scheduling." });
      return;
    }

    const normalizedTasks = normalizeTasks(baseTasks);
    const predictionResult = await predictExecutionTimes(normalizedTasks);

    const tasksWithPredictions = normalizedTasks.map((task, index) => ({
      ...task,
      predictedBurst: Math.max(
        1,
        Number(predictionResult.predictions[index] ?? task.burstEstimate),
      ),
    }));

    const scheduler = await runJavaScheduler(
      tasksWithPredictions,
      config.roundRobinQuantum,
    );

    let runId = null;
    if (req.app.locals.databaseConnected) {
      const run = await Run.create({
        source,
        predictionSource: predictionResult.source,
        warning: predictionResult.warning,
        inputTasks: tasksWithPredictions,
        scheduler,
      });
      runId = run.id;
    }

    res.json({
      runId,
      source,
      predictionSource: predictionResult.source,
      warning: predictionResult.warning,
      tasks: tasksWithPredictions,
      scheduler,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
