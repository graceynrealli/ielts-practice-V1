// @vitest-environment jsdom
import type { Overview as OverviewData, Permission } from "@ielts/shared";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Overview } from "./overview";

const overview = vi.fn();
const replace = vi.fn();
const permissions = vi.hoisted(() => ({ current: ["stats.read"] as Permission[] }));
vi.mock("../../lib/admin-api", () => ({ adminApi: { overview: (q: unknown) => overview(q) } }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
vi.mock("./admin-shell", async () => {
  const { hasPermission } = await import("@ielts/shared");
  return {
    usePermissions: () => permissions.current,
    useCan: (p: Permission) => hasPermission(permissions.current, p),
    firstAllowedHref: (granted: readonly Permission[]) => (granted.includes("audit.read") ? "/admin/audit" : null),
  };
});

const data = (over: Partial<OverviewData> = {}): OverviewData => ({
  range: "7d",
  learners: [
    { userId: "u1", name: "Grace", isAdmin: true, xp: 340, currentStreak: 3, lessonsPassed: 6, lastActiveAt: "2027-01-02T01:00:00.000Z" },
    { userId: "u2", name: "Minh", isAdmin: false, xp: 0, currentStreak: 0, lessonsPassed: 0, lastActiveAt: null },
  ],
  learning: {
    attempts: 23, lessonsPassed: 6, xp: 340, activeDays: 5, currentStreak: 3,
    daily: [{ day: "2027-01-01", attempts: 2 }, { day: "2027-01-02", attempts: 0 }],
    byLevel: [{ difficulty: "easy", passed: 6 }, { difficulty: "medium", passed: 4 }, { difficulty: "hard", passed: 1 }],
  },
  weak: {
    minAttempts: 3,
    lessons: [{ lessonId: "a1-14", title: "Hiện tại tiếp diễn", attempts: 5, wrongRate: 0.48 }],
    exerciseTypes: [{ type: "fill", answered: 64, wrong: 26 }],
  },
  content: {
    lessons: { published: 52, draft: 7, inReview: 1 },
    vocab: { published: 880, draft: 40 },
    coverage: [{ programId: "grammar", programName: "Ngữ pháp", levels: [{ code: "A1", lessons: 12 }, { code: "B2", lessons: 0 }] }],
  },
  ...over,
});

beforeEach(() => {
  permissions.current = ["stats.read"];
  overview.mockReset().mockResolvedValue(data());
  replace.mockReset();
});
afterEach(cleanup);

describe("Overview", () => {
  it("shows the three blocks and the learners from one call (AC1)", async () => {
    render(<Overview />);
    expect(await screen.findByRole("heading", { name: "Học tập" })).toBeTruthy();
    expect(overview).toHaveBeenCalledWith({ range: "7d" });
    expect(screen.getByText("23")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Hiện tại tiếp diễn" }).getAttribute("href")).toBe("/admin/lessons/a1-14");
    expect(screen.getByText("48%")).toBeTruthy();
    expect(screen.getByText("Điền từ")).toBeTruthy();
    expect(screen.getByText("880")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Người học" })).toBeTruthy();
  });

  it("never shows an email (AC9)", async () => {
    render(<Overview />);
    await screen.findByRole("heading", { name: "Học tập" });
    expect(document.body.textContent).not.toMatch(/@/);
  });

  it("asks again with the other range (AC2)", async () => {
    render(<Overview />);
    await screen.findByRole("heading", { name: "Học tập" });
    fireEvent.click(screen.getByRole("button", { name: "30 ngày" }));
    await waitFor(() => expect(overview).toHaveBeenLastCalledWith({ range: "30d" }));
    expect(screen.getByRole("button", { name: "30 ngày" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("asks for one learner from the picker or the Xem button (AC10)", async () => {
    render(<Overview />);
    await screen.findByRole("heading", { name: "Học tập" });
    fireEvent.click(screen.getByRole("button", { name: "Xem Minh" }));
    await waitFor(() => expect(overview).toHaveBeenLastCalledWith({ range: "7d", userId: "u2" }));
    fireEvent.change(screen.getByRole("combobox", { name: "Người học" }), { target: { value: "" } });
    await waitFor(() => expect(overview).toHaveBeenLastCalledWith({ range: "7d" }));
  });

  it("marks levels without a published lesson and shows empty texts (AC6)", async () => {
    overview.mockResolvedValue(data({ weak: { minAttempts: 3, lessons: [], exerciseTypes: [] }, content: { lessons: { published: 0, draft: 0, inReview: 0 }, vocab: { published: 0, draft: 0 }, coverage: [{ programId: "g", programName: "Ngữ pháp", levels: [{ code: "B2", lessons: 0 }] }] } }));
    render(<Overview />);
    expect(await screen.findByText("Chưa có bài nào đủ 3 lần làm để xếp hạng.")).toBeTruthy();
    expect(screen.getByText("Chưa có câu sai nào.")).toBeTruthy();
    expect(within(screen.getByRole("table", { name: "Ngữ pháp" })).getByText("0").className).toContain("adm-ov-gap");
  });

  it("offers a retry when loading fails", async () => {
    overview.mockRejectedValueOnce(new Error("x"));
    render(<Overview />);
    fireEvent.click(await screen.findByRole("button", { name: "Thử lại" }));
    expect(await screen.findByRole("heading", { name: "Học tập" })).toBeTruthy();
  });

  it("sends people without stats.read to their first page and asks for nothing (AC1)", () => {
    permissions.current = ["audit.read"];
    const { container } = render(<Overview />);
    expect(container.textContent).toBe("");
    expect(replace).toHaveBeenCalledWith("/admin/audit");
    expect(overview).not.toHaveBeenCalled();
  });
});
