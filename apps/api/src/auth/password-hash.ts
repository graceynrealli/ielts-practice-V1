import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";

/** Format: scrypt$N$r$p$<salt base64url>$<hash base64url>. Parameters travel with the hash so they can be raised later. */
const PREFIX = "scrypt";
const COST = 2 ** 15;
const BLOCK_SIZE = 8;
const PARALLELISM = 1;
const KEY_LENGTH = 64;
const SALT_LENGTH = 16;
const MAX_MEMORY = 128 * 1024 * 1024;

export const MIN_PASSWORD_LENGTH = 12;
export const MAX_PASSWORD_LENGTH = 200;

const derive = (password: string, salt: Buffer, cost: number, blockSize: number, parallelism: number, length: number): Promise<Buffer> =>
  new Promise((resolve, reject) => {
    const options: ScryptOptions = { N: cost, r: blockSize, p: parallelism, maxmem: MAX_MEMORY };
    scrypt(password.normalize("NFKC"), salt, length, options, (error, key) => (error ? reject(error) : resolve(key)));
  });

type ParsedHash = { cost: number; blockSize: number; parallelism: number; salt: Buffer; hash: Buffer };

const parseHash = (stored: string): ParsedHash | null => {
  const [prefix, cost, blockSize, parallelism, salt, hash, ...rest] = stored.split("$");
  if (prefix !== PREFIX || !cost || !blockSize || !parallelism || !salt || !hash || rest.length > 0) return null;
  const parsed = { cost: Number(cost), blockSize: Number(blockSize), parallelism: Number(parallelism), salt: Buffer.from(salt, "base64url"), hash: Buffer.from(hash, "base64url") };
  const sane = Number.isInteger(parsed.cost) && parsed.cost >= 2 ** 14 && parsed.cost <= 2 ** 20 && (parsed.cost & (parsed.cost - 1)) === 0;
  if (!sane || !Number.isInteger(parsed.blockSize) || parsed.blockSize < 1 || parsed.blockSize > 16) return null;
  if (!Number.isInteger(parsed.parallelism) || parsed.parallelism < 1 || parsed.parallelism > 4) return null;
  if (parsed.salt.length < 8 || parsed.hash.length < 32) return null;
  return parsed;
};

export const isValidPasswordHash = (stored: string): boolean => parseHash(stored) !== null;

export const passwordIssue = (password: string): string | null => {
  if (password.length < MIN_PASSWORD_LENGTH) return `Mật khẩu cần ít nhất ${MIN_PASSWORD_LENGTH} ký tự`;
  if (password.length > MAX_PASSWORD_LENGTH) return `Mật khẩu tối đa ${MAX_PASSWORD_LENGTH} ký tự`;
  return null;
};

export const hashPassword = async (password: string): Promise<string> => {
  const salt = randomBytes(SALT_LENGTH);
  const hash = await derive(password, salt, COST, BLOCK_SIZE, PARALLELISM, KEY_LENGTH);
  return [PREFIX, COST, BLOCK_SIZE, PARALLELISM, salt.toString("base64url"), hash.toString("base64url")].join("$");
};

/** Constant-time compare. A malformed stored hash never matches. */
export const verifyPassword = async (password: string, stored: string): Promise<boolean> => {
  const parsed = parseHash(stored);
  if (!parsed) return false;
  const candidate = await derive(password, parsed.salt, parsed.cost, parsed.blockSize, parsed.parallelism, parsed.hash.length);
  return timingSafeEqual(candidate, parsed.hash);
};
