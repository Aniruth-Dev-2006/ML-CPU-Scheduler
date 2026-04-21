import cors from "cors";
import express from "express";
import { connectDatabase } from "./config/db.js";
import { config } from "./config/env.js";
import healthRoutes from "./routes/healthRoutes.js";
import runRoutes from "./routes/runRoutes.js";
import schedulerRoutes from "./routes/schedulerRoutes.js";

const app = express();

app.locals.databaseConnected = false;

app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.use("/api", healthRoutes);
app.use("/api/scheduler", schedulerRoutes);
app.use("/api/runs", runRoutes);

app.use((error, req, res, next) => {
  console.error(error);
  res.status(500).json({
    error: error.message ?? "Internal Server Error",
  });
});

const startServer = async () => {
  app.locals.databaseConnected = await connectDatabase();
  app.listen(config.port, () => {
    console.log(`Server listening on http://localhost:${config.port}`);
  });
};

startServer();
