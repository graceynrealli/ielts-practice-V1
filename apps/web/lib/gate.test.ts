import { describe, expect, it } from "vitest";
import { gateRedirect, isPublicPath, returnPath, welcomeHref } from "./gate";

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

describe("invite link through the sign-in (FEAT-024)", () => {
  const invite = "/games/ghepchu/duel?code=K7M2QX";
  const welcome = `/welcome?next=${encodeURIComponent(invite)}`;
  it("keeps the code when a signed-out visitor is sent to /welcome", () => {
    expect(gateRedirect("/games/ghepchu/duel", false, "?code=K7M2QX")).toBe(welcome);
    expect(welcomeHref("/games/ghepchu/duel", "?code=K7M2QX")).toBe(welcome);
    expect(welcomeHref("/roadmap", "")).toBe("/welcome");
  });
  it("goes back to the invite once signed in", () => {
    expect(returnPath(`?next=${encodeURIComponent(invite)}`)).toBe(invite);
    expect(gateRedirect("/welcome", true, `?next=${encodeURIComponent(invite)}`)).toBe(invite);
  });
  it("keeps a valid code whatever else the link carries", () => {
    expect(welcomeHref("/games/ghepchu/duel", "?code=k7m2qx")).toBe(welcome);
    expect(gateRedirect("/games/ghepchu/duel", false, "?fbclid=IwAR0-x&code=K7M2QX")).toBe(welcome);
    expect(returnPath(`?next=${encodeURIComponent(`${invite}&x=https://evil.example`)}`)).toBe(invite);
  });
  it("drops a code that is not one, but still comes back to the duel", () => {
    const lobby = `/welcome?next=${encodeURIComponent("/games/ghepchu/duel")}`;
    expect(welcomeHref("/games/ghepchu/duel", "?code=%2F%2Fevil.example")).toBe(lobby);
    expect(welcomeHref("/games/ghepchu/duel", "?fbclid=1")).toBe(lobby);
  });
  it("never follows any other address", () => {
    for (const next of ["https://evil.example", "//evil.example", "/admin", "/games/ghepchu/duelx?code=K7M2QX", "/games/ghepchu/duel/../../../admin"]) {
      expect(returnPath(`?next=${encodeURIComponent(next)}`)).toBe("/roadmap");
    }
    expect(returnPath("")).toBe("/roadmap");
  });
});
