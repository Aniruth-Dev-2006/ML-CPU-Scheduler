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
  clientUrl: process.env.CLIENT_URL ?? "http://localhost:5173",
  sessionSecret: process.env.SESSION_SECRET ?? "dev_session_secret_change_me",
  googleClientId: process.env.GOOGLE_CLIENT_ID ?? "",
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
  googleCallbackUrl:
    process.env.GOOGLE_CALLBACK_URL ??
    `http://localhost:${toNumber(process.env.PORT, 5000)}/api/auth/google/callback`,
  authSuccessUrl:
    process.env.AUTH_SUCCESS_URL ?? "http://localhost:5173/app/scheduler",
  authFailureUrl:
    process.env.AUTH_FAILURE_URL ?? "http://localhost:5173/login?error=oauth_failed",
};
