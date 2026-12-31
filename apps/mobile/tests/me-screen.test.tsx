import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import type { Roadmap } from "@ielts/shared";
import MeScreen from "../app/(tabs)/me";
import RoadmapScreen from "../app/(tabs)/roadmap";
import { api } from "../lib/api";
import * as session from "../lib/session";
import { GUEST_KEY } from "../lib/local-store";
import { deviceStore } from "../lib/storage";

const mockPush = jest.fn();
jest.mock("../lib/api", () => ({ api: { getRoadmap: jest.fn(), getProgress: jest.fn(), getAttempts: jest.fn(), getStats: jest.fn() } }));
jest.mock("../lib/session", () => ({ useSession: jest.fn() }));
jest.mock("expo-router", () => {
  const { Text } = jest.requireActual("react-native");
  return {
    Link: ({ children }: { children: string }) => <Text>{children}</Text>,
    useRouter: () => ({ push: mockPush }),
    useFocusEffect: () => undefined,
  };
});

const mocked = api as unknown as Record<"getRoadmap" | "getProgress" | "getAttempts" | "getStats", jest.Mock>;
const roadmap: Roadmap = {
  track: "grammar",
  levels: [{ level: "A1", lessons: [{ id: "l1", slug: "one", title: "Bài một", order: 1 }, { id: "l2", slug: "two", title: "Bài hai", order: 2 }] }],
};
const base = {
  ready: true, user: null, notice: null, dismissNotice: jest.fn(), error: null, busy: false, googleConfigured: true, mockEnabled: false,
  signInGoogle: jest.fn(), signInMock: jest.fn(), signOut: jest.fn(), saveStatus: "idle", pending: 0, markStarted: jest.fn(), saveResult: jest.fn(), retrySync: jest.fn(),
};
const asGuest = () => (session.useSession as jest.Mock).mockReturnValue(base);
const asUser = () => (session.useSession as jest.Mock).mockReturnValue({ ...base, user: { id: "u", name: "An", email: "a@b.c" } });

beforeEach(async () => {
  Object.values(mocked).forEach((m) => m.mockReset());
  mockPush.mockReset();
  await deviceStore.removeItem(GUEST_KEY);
  mocked.getRoadmap.mockResolvedValue(roadmap);
});

describe("Của tôi", () => {
  it("guest with no attempts: empty state with a start button", async () => {
    asGuest();
    await render(<MeScreen />);
    expect(await screen.findByText("Bạn chưa làm bài nào. Bắt đầu với bài đầu tiên.")).toBeTruthy();
    expect(screen.getAllByText("A1 · Căn bản").length).toBeGreaterThan(0);
    await fireEvent.press(screen.getByLabelText("Bắt đầu"));
    expect(mockPush).toHaveBeenCalledWith({ pathname: "/lessons/[slug]", params: { slug: "one" } });
    expect(mocked.getProgress).not.toHaveBeenCalled();
  });

  it("signed in: shows streak, progress x/y, history and opens a lesson", async () => {
    asUser();
    mocked.getProgress.mockResolvedValue([{ lessonId: "l1", status: "completed", score: 90, updatedAt: "2026-12-01T00:00:00Z" }]);
    mocked.getAttempts.mockResolvedValue([{ id: "a1", lessonId: "l1", score: 90, createdAt: "2026-12-01T00:00:00Z" }]);
    mocked.getStats.mockResolvedValue({ currentStreakDays: 3, longestStreakDays: 3 });
    await render(<MeScreen />);
    expect(await screen.findByText("3 ngày liên tiếp")).toBeTruthy();
    expect(await screen.findByText("1/2 bài")).toBeTruthy();
    await fireEvent.press(await screen.findByLabelText(/^Bài một, 90 phần trăm/));
    expect(mockPush).toHaveBeenCalledWith({ pathname: "/lessons/[slug]", params: { slug: "one" } });
    expect(mocked.getAttempts).toHaveBeenCalledWith({ limit: 20 });
  });

  it("history error does not hide progress, and retry reloads only that block", async () => {
    asUser();
    mocked.getProgress.mockResolvedValue([]);
    mocked.getStats.mockResolvedValue({ currentStreakDays: 0, longestStreakDays: 0 });
    mocked.getAttempts.mockRejectedValueOnce(new Error("x")).mockResolvedValue([]);
    await render(<MeScreen />);
    expect(await screen.findByText("Không tải được lịch sử làm bài.")).toBeTruthy();
    expect(screen.getByText("Tiến độ theo trình độ")).toBeTruthy();
    await fireEvent.press(screen.getByLabelText("Thử lại"));
    await waitFor(() => expect(screen.getByText("Bạn chưa làm bài nào. Bắt đầu với bài đầu tiên.")).toBeTruthy());
    expect(mocked.getProgress).toHaveBeenCalledTimes(1);
  });
});

describe("Lộ trình with progress", () => {
  it("shows x/y, best score and the Học tiếp button", async () => {
    asUser();
    mocked.getProgress.mockResolvedValue([{ lessonId: "l1", status: "completed", score: 90, updatedAt: "2026-12-01T00:00:00Z" }]);
    await render(<RoadmapScreen />);
    expect(await screen.findByText("1/2 bài hoàn thành")).toBeTruthy();
    expect(screen.getByText("Cao nhất: 90%")).toBeTruthy();
    expect(screen.getByText("Học tiếp: Bài hai")).toBeTruthy();
  });

  it("still shows lessons when progress fails", async () => {
    asUser();
    mocked.getProgress.mockRejectedValue(new Error("x"));
    await render(<RoadmapScreen />);
    expect(await screen.findByText("Bài một")).toBeTruthy();
    expect(screen.getByText("2 bài")).toBeTruthy();
    expect(screen.queryByText(/Học tiếp/)).toBeNull();
  });
});
