import cors from "cors";
import express from "express";
import session from "express-session";
import passport from "passport";
import { connectDatabase } from "./config/db.js";
import { config } from "./config/env.js";
import { configurePassport } from "./config/passport.js";
import authRoutes from "./routes/authRoutes.js";
import healthRoutes from "./routes/healthRoutes.js";
import runRoutes from "./routes/runRoutes.js";
import schedulerRoutes from "./routes/schedulerRoutes.js";

const app = express();

app.locals.databaseConnected = false;
configurePassport();

const allowedOrigins = new Set(
  [config.clientUrl]
    .flatMap((value) => String(value).split(","))
    .map((value) => value.trim())
    .filter(Boolean),
);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error("CORS origin not allowed"));
    },
    credentials: true,
  }),
);

app.use(express.json({ limit: "1mb" }));
app.use(
  session({
    name: "svce.sid",
    secret: config.sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 1000 * 60 * 60 * 24 * 7,
    },
  }),
);
app.use(passport.initialize());
app.use(passport.session());

app.use("/api", healthRoutes);
app.use("/api/auth", authRoutes);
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
