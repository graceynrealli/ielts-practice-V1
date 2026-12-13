import { describe, expect, it } from "vitest";
import { hashPassword, isValidPasswordHash, passwordIssue, verifyPassword } from "./password-hash";

const SAMPLE = "correct horse battery";

describe("password hash", () => {
  it("verifies the right password and rejects a wrong one", async () => {
    const hash = await hashPassword(SAMPLE);
    expect(await verifyPassword(SAMPLE, hash)).toBe(true);
    expect(await verifyPassword(`${SAMPLE}!`, hash)).toBe(false);
  });

  it("uses a new salt every time and never contains the password", async () => {
    const [a, b] = await Promise.all([hashPassword(SAMPLE), hashPassword(SAMPLE)]);
    expect(a).not.toBe(b);
    expect(a).not.toContain(SAMPLE);
    expect(isValidPasswordHash(a)).toBe(true);
  });

  it.each(["", SAMPLE, "scrypt$1$1$1$a$b", "bcrypt$x$y$z$a$b", "scrypt$32768$8$1$AAAA$BBBB"])("rejects %j as a stored hash", async (value) => {
    expect(isValidPasswordHash(value)).toBe(false);
    expect(await verifyPassword(SAMPLE, value)).toBe(false);
  });

  it("enforces the length limits", () => {
    expect(passwordIssue("short")).not.toBeNull();
    expect(passwordIssue("x".repeat(201))).not.toBeNull();
    expect(passwordIssue(SAMPLE)).toBeNull();
  });
});
