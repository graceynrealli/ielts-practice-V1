import type { Section } from "@ielts/shared";
import { groupSections } from "../lib/lesson-view";

const text = (body: string): Section => ({ type: "text", body });
const tip = (body: string): Section => ({ type: "tip", kind: "tip", body });

describe("groupSections", () => {
  it("puts consecutive non-tip sections in one card and each tip on its own", () => {
    const groups = groupSections([text("a"), text("b"), tip("t1"), text("c"), tip("t2"), tip("t3")]);
    expect(groups.map((g) => g.kind)).toEqual(["card", "tip", "card", "tip", "tip"]);
    expect(groups[0]?.kind === "card" && groups[0].sections).toHaveLength(2);
  });
  it("keeps the order and handles an empty list", () => {
    expect(groupSections([])).toEqual([]);
    expect(groupSections([tip("only")])).toHaveLength(1);
  });
});
