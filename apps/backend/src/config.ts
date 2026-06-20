const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

export const config = {
  port: Number(process.env.PORT ?? 3001),
  mongoUri: process.env.MONGODB_URI ?? "mongodb://localhost:27017",
  mongoDbName: process.env.MONGODB_DB_NAME ?? "indoor_navigation",
  seedOnStartup: process.env.SEED_DB_ON_STARTUP === "true",
  jwtSecret: process.env.JWT_SECRET ?? "dev-secret-change-me",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "30d",
  // Web origin allowed to send credentialed (cookie) requests.
  webOrigin: process.env.WEB_ORIGIN ?? "http://localhost:5173",
  // Auth cookie attributes. Defaults suit local http dev; set COOKIE_SECURE=true
  // (and COOKIE_SAMESITE=none if web/api are cross-site) in production over HTTPS.
  cookieSecure: process.env.COOKIE_SECURE === "true",
  cookieSameSite: (process.env.COOKIE_SAMESITE ?? "lax") as
    | "lax"
    | "strict"
    | "none",
  cookieMaxAgeMs: THIRTY_DAYS_MS,
};
