// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SessionGuard } from "./session-guard";

let path = "/roadmap";
const stop = vi.fn();
const onSignedOutElsewhere = vi.fn<(cb: () => void) => () => void>(() => stop);
vi.mock("next/navigation", () => ({ usePathname: () => path }));
vi.mock("../lib/session", () => ({ fetchSession: async () => ({ id: "u1" }), onSignedOutElsewhere: (cb: () => void) => onSignedOutElsewhere(cb) }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("SessionGuard and a log-out in another tab", () => {
  it("listens on a private page and stops when it leaves", () => {
    path = "/roadmap";
    const view = render(<SessionGuard />);
    expect(onSignedOutElsewhere).toHaveBeenCalledTimes(1);
    view.unmount();
    expect(stop).toHaveBeenCalledTimes(1);
  });

  it("does not listen on a public page", () => {
    path = "/welcome";
    render(<SessionGuard />);
    expect(onSignedOutElsewhere).not.toHaveBeenCalled();
  });
});
