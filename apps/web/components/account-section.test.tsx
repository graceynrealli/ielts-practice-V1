import type { Me } from "@ielts/shared";
import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { AccountCard, AccountSection } from "./account-section";

vi.mock("../lib/session", () => ({
  fetchSession: () => Promise.resolve(null),
  logout: vi.fn(),
  sendSyncJob: vi.fn(),
}));

const me: Me = { id: "u1", email: "an@example.com", name: "An" };

describe("AccountCard", () => {
  it("shows the name, the email and a log-out button", () => {
    const html = renderToStaticMarkup(<AccountCard user={me} />);
    expect(html).toContain("Tài khoản");
    expect(html).toContain("An");
    expect(html).toContain("an@example.com");
    expect(html).toContain("Đăng xuất");
  });
});

describe("AccountSection", () => {
  it("shows nothing before a session is known (guest or signed out)", () => {
    expect(renderToStaticMarkup(<AccountSection />)).toBe("");
  });
});
