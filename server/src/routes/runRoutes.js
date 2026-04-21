import { Router } from "express";
import Run from "../models/Run.js";

const router = Router();

router.get("/", async (req, res, next) => {
  try {
    if (!req.app.locals.databaseConnected) {
      res.json({ runs: [] });
      return;
    }

    const limit = Math.max(1, Math.min(100, Number(req.query.limit) || 20));
    const runs = await Run.find()
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    res.json({ runs });
  } catch (error) {
    next(error);
  }
});

export default router;
