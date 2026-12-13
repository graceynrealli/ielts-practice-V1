import { describe, expect, it } from "vitest";
import { gateRedirect, isPublicPath } from "./gate";

describe("isPublicPath", () => {
  it("allows welcome and privacy only", () => {
    expect(isPublicPath("/welcome")).toBe(true);
    expect(isPublicPath("/privacy")).toBe(true);
    expect(isPublicPath("/roadmap")).toBe(false);
    expect(isPublicPath("/welcome-back")).toBe(false);
    expect(isPublicPath("/")).toBe(false);
  });
});

describe("gateRedirect (AC1-AC3)", () => {
  it("sends a signed-out visitor from every private page to /welcome", () => {
    for (const p of ["/", "/roadmap", "/lessons/a1-04", "/me", "/settings"]) expect(gateRedirect(p, false)).toBe("/welcome");
  });
  it("sends a signed-out visitor from /admin pages to the admin sign-in, which stays open", () => {
    for (const p of ["/admin", "/admin/xp", "/admin/lessons/a1-04"]) expect(gateRedirect(p, false)).toBe("/admin/login");
    expect(gateRedirect("/admin/login", false)).toBeNull();
    expect(gateRedirect("/administrator", false)).toBe("/welcome");
  });
  it("lets a signed-out visitor open /welcome and /privacy", () => {
    expect(gateRedirect("/welcome", false)).toBeNull();
    expect(gateRedirect("/privacy", false)).toBeNull();
  });
  it("lets a signed-in visitor through and sends /welcome to the roadmap", () => {
    expect(gateRedirect("/roadmap", true)).toBeNull();
    expect(gateRedirect("/privacy", true)).toBeNull();
    expect(gateRedirect("/welcome", true)).toBe("/roadmap");
  });
});
