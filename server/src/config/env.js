import dotenv from "dotenv";

dotenv.config();

const toNumber = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const config = {
  port: toNumber(process.env.PORT, 5000),
  mongoUri:
    process.env.MONGO_URI ?? "mongodb://127.0.0.1:27017/ml_cpu_scheduler",
  mlServiceUrl: process.env.ML_SERVICE_URL ?? "http://127.0.0.1:8000",
  javaSourcePath:
    process.env.JAVA_SOURCE_PATH ?? "../java-scheduler/src/SchedulerCLI.java",
  javaBinDir: process.env.JAVA_BIN_DIR ?? "../java-scheduler/bin",
  roundRobinQuantum: Math.max(1, toNumber(process.env.RR_QUANTUM, 2)),
  allowLiveCollector: process.env.ALLOW_LIVE_COLLECTOR !== "false",
};
