// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CourseImport } from "./course-import";

const courseImport = vi.hoisted(() => vi.fn());
vi.mock("../../lib/admin-api", () => ({ adminApi: { courseImport }, ValidationFailed: class extends Error {} }));
vi.mock("./admin-shell", () => ({ useCan: () => true }));

const preview = (title: string) => ({ deck: { id: title, level: "A1", title }, lessons: [{ id: `${title}-1`, title: "Bài 1", cardCount: 4, action: "create" }] });
const pick = (...names: string[]) =>
  fireEvent.change(document.querySelector("input[type=file]")!, {
    // jsdom's File has no text().
    target: { files: names.map((name) => Object.assign(new File(["x"], name), { text: async () => JSON.stringify({ name }) })) },
  });

afterEach(() => {
  cleanup();
  courseImport.mockReset();
});

describe("importing several deck files", () => {
  it("checks every file before importing and then imports them in name order", async () => {
    courseImport.mockImplementation(async (file: { name: string }) => preview(file.name));
    render(<CourseImport />);
    pick("b.json", "a.json");
    fireEvent.click(await screen.findByRole("button", { name: "Nhập 2 bài" }));
    await screen.findByRole("status");
    expect(courseImport.mock.calls.map(([file, dryRun]) => `${file.name}:${dryRun}`)).toEqual(["a.json:true", "b.json:true", "a.json:false", "b.json:false"]);
  });

  it("says which files already went in when a later one fails", async () => {
    courseImport.mockImplementation(async (file: { name: string }, dryRun: boolean) => {
      if (!dryRun && file.name === "b.json") throw new Error("offline");
      return preview(file.name);
    });
    render(<CourseImport />);
    pick("a.json", "b.json");
    fireEvent.click(await screen.findByRole("button", { name: "Nhập 2 bài" }));
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("b.json");
    expect(alert.textContent).toContain("Đã nhập thành bản nháp: a.json");
  });
});
