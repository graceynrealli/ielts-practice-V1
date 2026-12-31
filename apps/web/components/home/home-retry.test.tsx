// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HomeView } from "./home-view";

const mocks = vi.hoisted(() => ({ reload: vi.fn(), load: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("../me/use-me-data", () => ({ useMeData: () => ({ source: "server", progress: { status: "error" }, reload: mocks.reload }) }));
vi.mock("../../lib/course-client", () => ({ loadCourseProgress: mocks.load }));
vi.mock("../../lib/use-session-user", () => ({ useSessionUser: () => null }));

afterEach(cleanup);

describe("HomeView retry", () => {
  it("reads the vocabulary progress again too", async () => {
    mocks.load.mockResolvedValue({ status: "error" });
    render(<HomeView roadmaps={[{ track: "grammar", levels: [] }]} decks={[]} />);
    await vi.waitFor(() => expect(mocks.load).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole("button", { name: "Thử lại" }));
    expect(mocks.reload).toHaveBeenCalled();
    await vi.waitFor(() => expect(mocks.load).toHaveBeenCalledTimes(2));
  });
});
