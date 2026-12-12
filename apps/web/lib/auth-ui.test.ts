import { describe, expect, it } from "vitest";
import { decideAuthMode, extractCredential, LOGIN_ERROR_MESSAGE } from "./auth-ui";

describe("decideAuthMode", () => {
  it("uses Google when a client id is set, even if the mock is on", () => {
    expect(decideAuthMode("abc.apps.googleusercontent.com", true)).toBe("google");
  });
  it("uses the mock only without a client id", () => {
    expect(decideAuthMode(undefined, true)).toBe("mock");
    expect(decideAuthMode("  ", true)).toBe("mock");
  });
  it("is unavailable with neither", () => {
    expect(decideAuthMode("", false)).toBe("unavailable");
    expect(decideAuthMode(undefined, false)).toBe("unavailable");
  });
});

describe("extractCredential", () => {
  it("returns the ID token", () => {
    expect(extractCredential({ credential: "tok" })).toBe("tok");
  });
  it("returns null for missing or bad input", () => {
    expect(extractCredential(undefined)).toBeNull();
    expect(extractCredential(null)).toBeNull();
    expect(extractCredential({})).toBeNull();
    expect(extractCredential({ credential: "" })).toBeNull();
    expect(extractCredential({ credential: 5 })).toBeNull();
  });
  it("has the AC3 message", () => {
    expect(LOGIN_ERROR_MESSAGE).toBe("Không đăng nhập được. Bạn thử lại nhé.");
  });
});
