import { Router } from "express";

const router = Router();

router.get("/health", (req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    database: req.app.locals.databaseConnected ? "connected" : "disconnected",
  });
});

export default router;
