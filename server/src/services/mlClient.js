import { config } from "../config/env.js";

const heuristicPrediction = (task) => {
  const estimate =
    task.burstEstimate * 0.7 +
    task.queueLength * 0.18 +
    task.ioRatio * 3.5 +
    task.cpuLoad * 2.2 +
    (11 - task.priority) * 0.15;
  return Math.max(1, Number(estimate.toFixed(3)));
};

export const predictExecutionTimes = async (tasks) => {
  if (tasks.length === 0) {
    return { predictions: [], source: "none", warning: null };
  }

  try {
    const response = await fetch(`${config.mlServiceUrl}/predict`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ tasks }),
    });

    if (!response.ok) {
      throw new Error(`ML service returned ${response.status}`);
    }

    const payload = await response.json();
    if (!Array.isArray(payload.predictions)) {
      throw new Error("ML service response is missing predictions array");
    }

    const normalizedPredictions = payload.predictions.map((value, index) => {
      const numeric = Number(value);
      if (!Number.isFinite(numeric)) {
        return heuristicPrediction(tasks[index]);
      }
      return Math.max(1, Number(numeric.toFixed(3)));
    });

    if (normalizedPredictions.length !== tasks.length) {
      throw new Error("Prediction length mismatch");
    }

    return {
      predictions: normalizedPredictions,
      source: "fastapi-regression",
      warning: null,
    };
  } catch (error) {
    return {
      predictions: tasks.map(heuristicPrediction),
      source: "heuristic-fallback",
      warning: `FastAPI unavailable, using fallback predictions (${error.message}).`,
    };
  }
};
