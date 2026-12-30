// @vitest-environment jsdom
import { act, useEffect } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let credential: ((response: unknown) => void) | undefined;

vi.mock("next/script", () => ({
  default: ({ onLoad }: { onLoad: () => void }) => {
    useEffect(() => onLoad(), [onLoad]);
    return null;
  },
}));

const reply = (status: number) => new Response(JSON.stringify({ user: { id: "u1" } }), { status });

describe("GoogleSignIn while the API wakes", () => {
  let root: Root;
  let host: HTMLElement;
  const onSignedIn = vi.fn();
  const fetchMock = vi.fn<() => Promise<Response>>();

  beforeEach(async () => {
    vi.useFakeTimers();
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    vi.stubEnv("NEXT_PUBLIC_GOOGLE_CLIENT_ID", "client-id");
    vi.stubGlobal("fetch", fetchMock);
    window.google = { accounts: { id: { initialize: (config) => (credential = config.callback), renderButton: () => undefined } } };
    const { GoogleSignIn } = await import("./google-sign-in");
    host = document.body.appendChild(document.createElement("div"));
    root = createRoot(host);
    await act(async () => root.render(<GoogleSignIn onSignedIn={onSignedIn} />));
  });

  afterEach(() => {
    act(() => root.unmount());
    host.remove();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.resetAllMocks();
  });

  const press = () => act(async () => credential?.({ credential: "token" }));

  it("ignores a second press while the first login is still running", async () => {
    fetchMock.mockResolvedValue(reply(503));
    await press();
    await press();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("does not sign in after the learner has left the screen", async () => {
    fetchMock.mockResolvedValueOnce(reply(503)).mockResolvedValue(reply(200));
    await press();
    await act(async () => root.render(null));
    await act(async () => vi.advanceTimersByTimeAsync(60_000));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(onSignedIn).not.toHaveBeenCalled();
  });
});
