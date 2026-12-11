import { join } from "node:path";

export type AppConfig = {
  jwtSecret: string;
  /** One or more Google OAuth client ids (web, Android, iOS); an ID token must be issued for one of them. */
  googleClientIds: string[];
  lessonsDir: string;
  webOrigin: string;
  accessTtlSeconds: number;
  refreshTtlSeconds: number;
};

const required = (name: string): string => {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable ${name}`);
  return value;
};

const MIN_JWT_SECRET_LENGTH = 32;

const requireJwtSecret = (): string => {
  const secret = required("JWT_SECRET");
  if (secret.length < MIN_JWT_SECRET_LENGTH) {
    throw new Error(`JWT_SECRET must be at least ${MIN_JWT_SECRET_LENGTH} characters`);
  }
  return secret;
};

export const loadConfig = (): AppConfig => ({
  jwtSecret: requireJwtSecret(),
  googleClientIds: required("GOOGLE_CLIENT_ID").split(",").map((id) => id.trim()).filter(Boolean),
  lessonsDir: process.env["LESSONS_DIR"] ?? join(__dirname, "../../../content/lessons"),
  webOrigin: process.env["WEB_ORIGIN"] ?? "http://localhost:3000",
  accessTtlSeconds: 15 * 60,
  refreshTtlSeconds: 30 * 24 * 60 * 60,
});

export const APP_CONFIG = Symbol("APP_CONFIG");
