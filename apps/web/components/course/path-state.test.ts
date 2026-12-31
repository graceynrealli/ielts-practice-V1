import { describe, expect, it } from "vitest";
import { lessonPathStates } from "./path-state";

const lessons = [{ id: "d-1" }, { id: "d-2" }, { id: "d-3" }];
const done = (lessonId: string) => ({ lessonId, cardsDone: true, passed: [] });
const states = (...ids: string[]) => [...lessonPathStates(lessons, ids.map(done)).values()];

describe("lessonPathStates", () => {
  it("starts on the first lesson", () => expect(states()).toEqual(["current", "locked", "locked"]));
  it("moves to the lesson after a finished one", () => expect(states("d-1")).toEqual(["done", "current", "locked"]));
  it("has no current lesson once all are done", () => expect(states("d-1", "d-2", "d-3")).toEqual(["done", "done", "done"]));
  it("marks only the first open lesson as current", () => expect(states("d-2")).toEqual(["current", "done", "open"]));
});
