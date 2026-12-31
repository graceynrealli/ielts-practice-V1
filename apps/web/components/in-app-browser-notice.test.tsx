// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { InAppBrowserNotice } from "./in-app-browser-notice";

const ZALO = "Mozilla/5.0 (iPhone) AppleWebKit/605.1.15 Mobile/15E148 Zalo iOS/520";
const CHROME = "Mozilla/5.0 (X11; Linux x86_64) Chrome/126.0 Safari/537.36";

describe("InAppBrowserNotice", () => {
  let root: Root;
  let host: HTMLElement;
  const writeText = vi.fn<(text: string) => Promise<void>>();

  const show = async (userAgent: string, address: string) => {
    window.history.replaceState(null, "", address);
    vi.stubGlobal("navigator", { userAgent, clipboard: { writeText } });
    await act(async () => root.render(<InAppBrowserNotice />));
  };
  const copy = () => act(async () => host.querySelector("button")!.click());

  beforeEach(() => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    writeText.mockReset().mockResolvedValue(undefined);
    host = document.body.appendChild(document.createElement("div"));
    root = createRoot(host);
  });

  afterEach(() => {
    act(() => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  });

  it("shows nothing in a normal browser", async () => {
    await show(CHROME, "/welcome");
    expect(host.textContent).toBe("");
  });

  it("copies the invite link the visitor came with", async () => {
    await show(ZALO, `/welcome?next=${encodeURIComponent("/games/memory/duel?code=ABC234")}`);
    expect(host.textContent).toContain("Chrome hoặc Safari");
    await copy();
    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/games/memory/duel?code=ABC234`);
    expect(host.querySelector("button")!.textContent).toBe("Đã sao chép link");
  });

  it("shows the link to copy by hand when the clipboard is refused", async () => {
    writeText.mockRejectedValue(new Error("denied"));
    await show(ZALO, "/welcome");
    await copy();
    // Only the link is selected by one tap, never the sentence before it.
    expect(host.querySelector(".in-app-link")!.textContent).toBe(`${window.location.origin}/`);
  });
});
