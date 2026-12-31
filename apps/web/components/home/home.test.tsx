import type { ContinueItem, Roadmap } from "@ielts/shared";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { homeContinueState } from "./continue-state";
import { HomeContent } from "./home-view";

const grammar: Roadmap = { track: "grammar", levels: [{ level: "A1", lessons: [{ id: "a", slug: "bai-mot", title: "Bài một", order: 1 }] }] };
const ready = { status: "ready", data: [] } as const;
const render = ({ name }: { name: string | null }, items: ContinueItem[] = []) =>
  renderToStaticMarkup(<HomeContent name={name} state={{ status: "ready", data: items }} onRetry={() => undefined} />);

describe("homeContinueState", () => {
  it("errors instead of saying finished when no roadmap loaded", () => {
    expect(homeContinueState({ roadmaps: [], decks: [], progress: { ...ready, data: [] }, course: [] })).toEqual({ status: "error" });
  });
  it("errors when progress failed", () => {
    expect(homeContinueState({ roadmaps: [grammar], decks: [], progress: { status: "error" }, course: [] }).status).toBe("error");
  });
  it("waits for course progress", () => {
    expect(homeContinueState({ roadmaps: [grammar], decks: [], progress: { ...ready, data: [] }, course: null }).status).toBe("loading");
  });
  it("still offers the lesson without vocabulary decks", () => {
    const state = homeContinueState({ roadmaps: [grammar], decks: [], progress: { ...ready, data: [] }, course: [] });
    expect(state).toMatchObject({ status: "ready", data: [{ kind: "path", started: false }] });
  });
});

describe("HomeContent", () => {
  it("greets by name, and never calls a signed-in learner new", () => {
    expect(render({ name: "Lan" })).toContain("Chào, Lan");
    expect(render({ name: null })).toContain("Chào bạn");
    expect(render({ name: null })).not.toContain("Chào bạn mới");
    expect(render({ name: "" })).not.toContain("Chào, ");
  });
  it("shows the practice tiles", () => {
    expect(render({ name: null })).toContain('href="/phat-am"');
    expect(render({ name: null })).toContain('href="/games"');
  });
});

describe("a partly loaded roadmap list", () => {
  it("is an error when the grammar roadmap is missing, never finished or a start elsewhere", () => {
    const empty: Roadmap = { track: "cefr", levels: [] };
    expect(homeContinueState({ roadmaps: [empty], decks: [], progress: { status: "ready", data: [] }, course: [] })).toEqual({ status: "error" });
  });
});
