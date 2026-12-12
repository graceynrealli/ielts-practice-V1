import { join } from "node:path";

export type AppConfig = {
  jwtSecret: string;
  /** One or more Google OAuth client ids (web, Android, iOS); an ID token must be issued for one of them. */
  googleClientIds: string[];
  /** Dev-only login as a demo user. Only allowed when NODE_ENV is development or test. */
  mockAuth: boolean;
  lessonsDir: string;
  /** Lower-case emails that become admins on login (ADMIN_EMAILS, comma-separated). */
  adminEmails: string[];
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

const MOCK_AUTH_ENVIRONMENTS = ["development", "test"];

const parseClientIds = (raw: string): string[] =>
  raw.split(",").map((id) => id.trim()).filter(Boolean);

export const loadConfig = (env: Env = process.env): AppConfig => {
  const mockAuth = env["AUTH_MOCK"] === "true";
  // Allowlist, not blocklist: a deploy that forgets NODE_ENV must not expose the demo login.
  if (mockAuth && !MOCK_AUTH_ENVIRONMENTS.includes(env["NODE_ENV"] ?? "")) {
    throw new Error("AUTH_MOCK=true is only allowed when NODE_ENV is development or test");
  }
  return {
    jwtSecret: requireJwtSecret(env),
    googleClientIds: mockAuth ? parseClientIds(env["GOOGLE_CLIENT_ID"] ?? "") : parseClientIds(required(env, "GOOGLE_CLIENT_ID")),
    mockAuth,
    adminEmails: parseClientIds(env["ADMIN_EMAILS"] ?? "").map((e) => e.toLowerCase()),
    lessonsDir: env["LESSONS_DIR"] ?? join(__dirname, "../../../content/lessons"),
    webOrigin: env["WEB_ORIGIN"] ?? "http://localhost:3000",
    accessTtlSeconds: 15 * 60,
    refreshTtlSeconds: 30 * 24 * 60 * 60,
  };
};

export const APP_CONFIG = Symbol("APP_CONFIG");
