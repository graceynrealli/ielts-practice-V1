import { join } from "node:path";

export type AppConfig = {
  jwtSecret: string;
  /** One or more Google OAuth client ids (web, Android, iOS); an ID token must be issued for one of them. */
  googleClientIds: string[];
  /** Dev-only login as a demo user. Never allowed when NODE_ENV=production. */
  mockAuth: boolean;
  lessonsDir: string;
  webOrigin: string;
  accessTtlSeconds: number;
  refreshTtlSeconds: number;
};

type Env = Record<string, string | undefined>;

const required = (env: Env, name: string): string => {
  const value = env[name];
  if (!value) throw new Error(`Missing required environment variable ${name}`);
  return value;
};

const MIN_JWT_SECRET_LENGTH = 32;

const requireJwtSecret = (env: Env): string => {
  const secret = required(env, "JWT_SECRET");
  if (secret.length < MIN_JWT_SECRET_LENGTH) {
    throw new Error(`JWT_SECRET must be at least ${MIN_JWT_SECRET_LENGTH} characters`);
  }
  return secret;
};

const parseClientIds = (raw: string): string[] =>
  raw.split(",").map((id) => id.trim()).filter(Boolean);

export const loadConfig = (env: Env = process.env): AppConfig => {
  const mockAuth = env["AUTH_MOCK"] === "true";
  if (mockAuth && env["NODE_ENV"] === "production") {
    throw new Error("AUTH_MOCK must not be enabled when NODE_ENV=production");
  }
  return {
    jwtSecret: requireJwtSecret(env),
    googleClientIds: mockAuth ? parseClientIds(env["GOOGLE_CLIENT_ID"] ?? "") : parseClientIds(required(env, "GOOGLE_CLIENT_ID")),
    mockAuth,
    lessonsDir: env["LESSONS_DIR"] ?? join(__dirname, "../../../content/lessons"),
    webOrigin: env["WEB_ORIGIN"] ?? "http://localhost:3000",
    accessTtlSeconds: 15 * 60,
    refreshTtlSeconds: 30 * 24 * 60 * 60,
  };
};

export const APP_CONFIG = Symbol("APP_CONFIG");
