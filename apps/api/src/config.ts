import { join } from "node:path";
import { isValidPasswordHash } from "./auth/password-hash";

export type AppConfig = {
  jwtSecret: string;
  /** One or more Google OAuth client ids (web, Android, iOS); an ID token must be issued for one of them. */
  googleClientIds: string[];
  /** Dev-only login as a demo user. Only allowed when NODE_ENV is development or test. */
  mockAuth: boolean;
  lessonsDir: string;
  /** Lower-case emails that become admins on login (ADMIN_EMAILS, comma-separated). */
  adminEmails: string[];
  /** Admin account kept in step with ADMIN_USERNAME + ADMIN_PASSWORD_HASH on every start; null = password login has no bootstrap. */
  adminLogin: { username: string; passwordHash: string } | null;
  webOrigin: string;
  /** Online duels (FEAT-024); on unless DUEL_ENABLED=false. */
  duelEnabled: boolean;
  /** Lật thẻ and Tìm từ duels (FEAT-029, FEAT-030); on unless set to false, and each needs DUEL_ENABLED too. */
  duelMemoryEnabled: boolean;
  duelWordsearchEnabled: boolean;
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

/** Login name: lower-case letters, digits and . _ - @ +; so both "admin" and an email work. */
export const USERNAME_PATTERN = /^[a-z0-9._@+-]{3,254}$/;

const MOCK_AUTH_ENVIRONMENTS = ["development", "test"];

const parseClientIds = (raw: string): string[] =>
  raw.split(",").map((id) => id.trim()).filter(Boolean);

const parseAdminLogin = (env: Env): AppConfig["adminLogin"] => {
  const username = (env["ADMIN_USERNAME"] ?? "").trim().toLowerCase();
  const passwordHash = (env["ADMIN_PASSWORD_HASH"] ?? "").trim();
  if (!username && !passwordHash) return null;
  if (!username || !passwordHash) throw new Error("ADMIN_USERNAME and ADMIN_PASSWORD_HASH must be set together");
  if (!USERNAME_PATTERN.test(username)) throw new Error("ADMIN_USERNAME is not a valid username");
  // A plain password pasted by mistake must stop the start, not become the stored secret.
  if (!isValidPasswordHash(passwordHash)) throw new Error("ADMIN_PASSWORD_HASH is not a hash made by `admin:hash`");
  return { username, passwordHash };
};

/** Folder of the lesson JSON files; the content CLI needs only this, not the auth settings. */
export const resolveLessonsDir = (env: Env = process.env): string => env["LESSONS_DIR"] ?? join(__dirname, "../../../content/lessons");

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
    adminLogin: parseAdminLogin(env),
    lessonsDir: resolveLessonsDir(env),
    webOrigin: env["WEB_ORIGIN"] ?? "http://localhost:3000",
    duelEnabled: env["DUEL_ENABLED"] !== "false",
    duelMemoryEnabled: env["DUEL_MEMORY_ENABLED"] !== "false",
    duelWordsearchEnabled: env["DUEL_WORDSEARCH_ENABLED"] !== "false",
    accessTtlSeconds: 15 * 60,
    refreshTtlSeconds: 30 * 24 * 60 * 60,
  };
};

export const APP_CONFIG = Symbol("APP_CONFIG");
