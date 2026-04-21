import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { config } from "./env.js";

let oauthConfigured = false;

export const isGoogleAuthEnabled = () =>
  Boolean(config.googleClientId && config.googleClientSecret);

export const configurePassport = () => {
  if (oauthConfigured) {
    return true;
  }

  if (!isGoogleAuthEnabled()) {
    console.warn(
      "Google OAuth is disabled. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to enable login.",
    );
    return false;
  }

  passport.serializeUser((user, done) => {
    done(null, user);
  });

  passport.deserializeUser((user, done) => {
    done(null, user);
  });

  passport.use(
    new GoogleStrategy(
      {
        clientID: config.googleClientId,
        clientSecret: config.googleClientSecret,
        callbackURL: config.googleCallbackUrl,
      },
      (accessToken, refreshToken, profile, done) => {
        const email = profile.emails?.[0]?.value ?? null;
        const photo = profile.photos?.[0]?.value ?? null;

        done(null, {
          id: profile.id,
          displayName: profile.displayName ?? email ?? "Google User",
          email,
          photo,
          provider: "google",
        });
      },
    ),
  );

  oauthConfigured = true;
  return true;
};
