import { describe, expect, it, vi } from "vitest";
import { scrollToCurrentNode } from "./scroll-to-current";

const setup = (over: { hash?: string; scrollY?: number; top?: number; bottom?: number; reduce?: boolean; node?: boolean } = {}) => {
  const scrollIntoView = vi.fn();
  const node = { getBoundingClientRect: () => ({ top: over.top ?? 900, bottom: over.bottom ?? 990 }) as DOMRect, scrollIntoView };
  const env = {
    document: { querySelector: vi.fn(() => (over.node === false ? null : node)) },
    window: {
      scrollY: over.scrollY ?? 0,
      innerHeight: 700,
      location: { hash: over.hash ?? "" },
      matchMedia: () => ({ matches: over.reduce ?? false }),
    },
  };
  return { env, scrollIntoView };
};

describe("scrollToCurrentNode", () => {
  it("scrolls a hidden current node to the middle, smoothly", () => {
    const { env, scrollIntoView } = setup();
    expect(scrollToCurrentNode(env)).toBe(true);
    expect(scrollIntoView).toHaveBeenCalledWith({ block: "center", behavior: "smooth" });
  });

  it("jumps without animation when the person asked for reduced motion", () => {
    const { env, scrollIntoView } = setup({ reduce: true });
    scrollToCurrentNode(env);
    expect(scrollIntoView).toHaveBeenCalledWith({ block: "center", behavior: "auto" });
  });

  it("does nothing when there is no current node", () => {
    const { env, scrollIntoView } = setup({ node: false });
    expect(scrollToCurrentNode(env)).toBe(false);
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it("leaves a node that is already fully in view where it is", () => {
    const { env, scrollIntoView } = setup({ top: 300, bottom: 390 });
    expect(scrollToCurrentNode(env)).toBe(false);
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it("treats a node under the sticky header as hidden", () => {
    const { env, scrollIntoView } = setup({ top: 40, bottom: 130 });
    expect(scrollToCurrentNode(env)).toBe(true);
    expect(scrollIntoView).toHaveBeenCalled();
  });

  it("respects a #hash and a page that is already scrolled", () => {
    const hash = setup({ hash: "#x" });
    expect(scrollToCurrentNode(hash.env)).toBe(false);
    const scrolled = setup({ scrollY: 300 });
    expect(scrollToCurrentNode(scrolled.env)).toBe(false);
    expect(hash.scrollIntoView).not.toHaveBeenCalled();
    expect(scrolled.scrollIntoView).not.toHaveBeenCalled();
  });
});
