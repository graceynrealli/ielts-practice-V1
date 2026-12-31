import { act, fireEvent, render, screen } from "@testing-library/react-native";
import type { CourseDeck, Roadmap, Track } from "@ielts/shared";
import { HomeScreen } from "../components/home/home-screen";
import { api } from "../lib/api";
import { StyleSheet } from "react-native";
import { COURSE_GUEST_KEY } from "../lib/course-progress";
import { loadHomeContent } from "../lib/home-data";
import { GUEST_KEY } from "../lib/local-store";
import * as session from "../lib/session";
import { deviceStore } from "../lib/storage";

const mockPush = jest.fn();
const mockFocus = new Set<() => void>();
jest.mock("../lib/api", () => ({
  api: { getRoadmap: jest.fn(), getCourseDecks: jest.fn(), getCourseDeck: jest.fn(), getProgress: jest.fn(), getStats: jest.fn(), getCourseProgress: jest.fn() },
}));
jest.mock("../lib/session", () => ({ useSession: jest.fn() }));
jest.mock("expo-router", () => ({
  useRouter: () => ({ push: mockPush }),
  useFocusEffect: (effect: () => void) => {
    mockFocus.add(effect);
    jest.requireActual("react").useEffect(effect, [effect]);
  },
}));

const mocked = api as unknown as Record<"getRoadmap" | "getCourseDecks" | "getCourseDeck" | "getProgress" | "getStats" | "getCourseProgress", jest.Mock>;
const grammar: Roadmap = { track: "grammar", levels: [{ level: "A1", lessons: [{ id: "l1", slug: "one", title: "Bài một", order: 1 }, { id: "l2", slug: "two", title: "Bài hai", order: 2 }] }] };
const empty = (track: Track): Roadmap => ({ track, levels: [] });
const deck: CourseDeck = {
  id: "a1", level: "A1", title: "Từ vựng A1", order: 1, lessonCount: 2, cardCount: 8,
  lessons: [{ id: "v1", order: 1, title: "Chào hỏi", cardCount: 4 }, { id: "v2", order: 2, title: "Gia đình", cardCount: 4 }],
};
const base = { ready: true, user: null, notice: null, saveStatus: "idle", pending: 0, savedCount: 0 };
const asGuest = () => (session.useSession as jest.Mock).mockReturnValue(base);
const asUser = (name: string) => (session.useSession as jest.Mock).mockReturnValue({ ...base, user: { id: "u", name, email: "a@b.c" } });

beforeEach(async () => {
  Object.values(mocked).forEach((m) => m.mockReset());
  mockPush.mockReset();
  mockFocus.clear();
  await deviceStore.removeItem(GUEST_KEY);
  await deviceStore.removeItem(COURSE_GUEST_KEY);
  mocked.getRoadmap.mockImplementation(async (track: Track) => (track === "grammar" ? grammar : empty(track)));
  mocked.getCourseDecks.mockResolvedValue([]);
  mocked.getProgress.mockResolvedValue([]);
  mocked.getCourseProgress.mockResolvedValue([]);
  mocked.getStats.mockResolvedValue({ currentStreakDays: 0, longestStreakDays: 0, totalXp: 0 });
});

describe("loadHomeContent", () => {
  it("keeps the tie order and leaves out a failed roadmap", async () => {
    mocked.getRoadmap.mockImplementation(async (track: Track) => {
      if (track === "cefr") throw new Error("x");
      return empty(track);
    });
    expect((await loadHomeContent(api)).roadmaps.map((r) => r.track)).toEqual(["grammar", "ielts"]);
  });
  it("throws when no roadmap loads", async () => {
    mocked.getRoadmap.mockRejectedValue(new Error("x"));
    await expect(loadHomeContent(api)).rejects.toThrow();
  });
  it("goes on without the vocabulary course", async () => {
    mocked.getCourseDecks.mockRejectedValue(new Error("x"));
    expect((await loadHomeContent(api)).decks).toEqual([]);
  });
});

describe("Trang chủ", () => {
  it("welcomes a guest and starts the first lesson", async () => {
    asGuest();
    await render(<HomeScreen />);
    expect(screen.getByText("Chào bạn mới")).toBeTruthy();
    expect(screen.getByText("Đăng nhập để lưu tiến độ")).toBeTruthy();
    await fireEvent.press(await screen.findByLabelText("Bắt đầu học"));
    expect(mockPush).toHaveBeenCalledWith({ pathname: "/lessons/[slug]", params: { slug: "one" } });
  });

  it("greets a signed-in learner by name", async () => {
    asUser("Lan");
    await render(<HomeScreen />);
    expect(screen.getByText("Chào, Lan")).toBeTruthy();
    expect(screen.queryByText("Chào bạn mới")).toBeNull();
    expect(screen.queryByText("Đăng nhập để lưu tiến độ")).toBeNull();
  });

  it("keeps the streak chip off the right screen edge", async () => {
    asUser("Lan");
    mocked.getStats.mockResolvedValue({ currentStreakDays: 3, longestStreakDays: 3, totalXp: 10 });
    await render(<HomeScreen />);
    // The row cancels the content padding and the chip has no margin of its own.
    let row = (await screen.findByText("3")).parent;
    while (row && StyleSheet.flatten(row.props.style)?.flexWrap !== "wrap") row = row.parent;
    expect(StyleSheet.flatten(row?.props.style)?.paddingRight).toBe(16);
  });

  it("does not call a signed-in learner without a name new", async () => {
    asUser("");
    await render(<HomeScreen />);
    expect(screen.getByText("Chào bạn")).toBeTruthy();
  });

  it("offers the latest place with a button and the other as a row", async () => {
    asUser("Lan");
    mocked.getCourseDecks.mockResolvedValue([deck]);
    mocked.getCourseDeck.mockResolvedValue(deck);
    mocked.getProgress.mockResolvedValue([{ lessonId: "l1", status: "completed", score: 90, updatedAt: "2026-12-02T00:00:00Z" }]);
    mocked.getCourseProgress.mockResolvedValue([{ lessonId: "v1", cardsDone: true, passed: [], updatedAt: "2026-12-01T00:00:00Z" }]);
    await render(<HomeScreen />);
    await fireEvent.press(await screen.findByLabelText("Học tiếp"));
    expect(mockPush).toHaveBeenCalledWith({ pathname: "/lessons/[slug]", params: { slug: "two" } });
    await fireEvent.press(screen.getByLabelText("Cũng đang học · Từ vựng A1: Bài 2 · xong 1/2 bài"));
    expect(mockPush).toHaveBeenCalledWith({ pathname: "/course/lessons/[lessonId]", params: { lessonId: "v2" } });
  });

  it.each(["progress", "roadmaps"])("shows an error, not a finished or empty card, when %s fail", async (what) => {
    asUser("Lan");
    if (what === "progress") mocked.getProgress.mockRejectedValue(new Error("x"));
    else mocked.getRoadmap.mockRejectedValue(new Error("x"));
    await render(<HomeScreen />);
    expect(await screen.findByLabelText("Thử lại")).toBeTruthy();
    expect(screen.queryByText("Bạn đã học hết các bài hiện có!")).toBeNull();
    expect(screen.queryByLabelText("Bắt đầu học")).toBeNull();
  });

  it("says when everything is finished", async () => {
    asUser("Lan");
    mocked.getProgress.mockResolvedValue(["l1", "l2"].map((lessonId) => ({ lessonId, status: "completed", score: 90, updatedAt: "2026-12-01T00:00:00Z" })));
    await render(<HomeScreen />);
    expect(await screen.findByText("Bạn đã học hết các bài hiện có!")).toBeTruthy();
  });

  it("opens pronunciation and games", async () => {
    asGuest();
    await render(<HomeScreen />);
    await fireEvent.press(screen.getByLabelText("Phát âm"));
    await fireEvent.press(screen.getByLabelText("Game"));
    expect(mockPush).toHaveBeenCalledWith("/phat-am");
    expect(mockPush).toHaveBeenCalledWith("/games");
  });
});

describe("Trang chủ after a failed read", () => {
  it("is an error without the grammar roadmap", async () => {
    mocked.getRoadmap.mockImplementation(async (track: Track) => {
      if (track === "grammar") throw new Error("x");
      return empty(track);
    });
    await expect(loadHomeContent(api)).rejects.toThrow();
  });

  it("reads the vocabulary progress again on Thử lại", async () => {
    asUser("Lan");
    mocked.getProgress.mockRejectedValueOnce(new Error("x")).mockResolvedValue([]);
    mocked.getCourseProgress.mockRejectedValueOnce(new Error("x")).mockResolvedValue([]);
    await render(<HomeScreen />);
    await fireEvent.press(await screen.findByLabelText("Thử lại"));
    expect(await screen.findByLabelText("Bắt đầu học")).toBeTruthy();
    expect(mocked.getCourseProgress).toHaveBeenCalledTimes(2);
  });

  it("loads a missing deck again when the tab is shown, and leaves a complete page alone", async () => {
    asGuest();
    mocked.getCourseDecks.mockRejectedValueOnce(new Error("x")).mockResolvedValue([]);
    await render(<HomeScreen />);
    await screen.findByLabelText("Bắt đầu học");
    await act(async () => { mockFocus.forEach((focus) => focus()); });
    expect(mocked.getCourseDecks).toHaveBeenCalledTimes(2);
    await screen.findByLabelText("Bắt đầu học");
    await act(async () => { mockFocus.forEach((focus) => focus()); });
    expect(mocked.getCourseDecks).toHaveBeenCalledTimes(2);
  });
});
