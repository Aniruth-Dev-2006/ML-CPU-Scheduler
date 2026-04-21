import { Router } from "express";
import passport from "passport";
import { config } from "../config/env.js";
import { isGoogleAuthEnabled } from "../config/passport.js";

const router = Router();

router.get("/google", (req, res, next) => {
  if (!isGoogleAuthEnabled()) {
    res.status(503).json({
      error: "Google OAuth is not configured on the server.",
    });
    return;
  }

  passport.authenticate("google", {
    scope: ["profile", "email"],
    prompt: "select_account",
  })(req, res, next);
});

router.get(
  "/google/callback",
  (req, res, next) => {
    if (!isGoogleAuthEnabled()) {
      res.redirect(config.authFailureUrl);
      return;
    }
    next();
  },
  passport.authenticate("google", {
    failureRedirect: config.authFailureUrl,
    session: true,
  }),
  (req, res) => {
    res.redirect(config.authSuccessUrl);
  },
);

router.get("/me", (req, res) => {
  const authenticated = Boolean(req.isAuthenticated?.() && req.user);

  res.json({
    authenticated,
    user: authenticated ? req.user : null,
  });
});

router.post("/logout", (req, res, next) => {
  req.logout((logoutError) => {
    if (logoutError) {
      next(logoutError);
      return;
    }

    if (!req.session) {
      res.json({ success: true });
      return;
    }

    req.session.destroy((sessionError) => {
      if (sessionError) {
        next(sessionError);
        return;
      }

      res.clearCookie("svce.sid");
      res.json({ success: true });
    });
  });
});

export default router;
