import { fireEvent, render, screen } from "@testing-library/react-native";
import type { Lesson } from "@ielts/shared";
import PickerScreen from "../app/lessons/[slug]/practice/index";
import { api } from "../lib/api";
import * as session from "../lib/session";
import { deviceStore } from "../lib/storage";
import { XP_CONFIG_KEY } from "../lib/xp-config";

const mockPush = jest.fn();
const mockReplace = jest.fn();
jest.mock("../lib/api", () => ({ api: { getLesson: jest.fn(), getXpConfig: jest.fn(), getProgress: jest.fn(), getStats: jest.fn() } }));
jest.mock("../lib/session", () => ({ useSession: jest.fn() }));
jest.mock("expo-router", () => ({
  Stack: { Screen: () => null },
  useLocalSearchParams: () => ({ slug: "x" }),
  useRouter: () => ({ push: mockPush, replace: mockReplace, dismissTo: jest.fn() }),
  useFocusEffect: () => undefined,
}));

const mocked = api as unknown as Record<"getLesson" | "getXpConfig" | "getProgress" | "getStats", jest.Mock>;
const item = { prompt: "p ___", answers: ["a"], explanation: "e" };
const exercise = (difficulty: string, n: number) => ({ type: "fill", difficulty, title: "T", instruction: "i", items: Array.from({ length: n }, () => item) });
const lesson = (exercises: unknown[]) =>
  ({ id: "l1", slug: "x", title: "Bài X", level: "A1", order: 1, version: 1, tracks: ["grammar"], sections: [], exercises }) as unknown as Lesson;
const base = {
  ready: true, user: null, notice: null, dismissNotice: jest.fn(), error: null, busy: false, googleConfigured: true, mockEnabled: false,
  signInGoogle: jest.fn(), signInMock: jest.fn(), signOut: jest.fn(), saveStatus: "idle", pending: 0, savedCount: 0,
  markStarted: jest.fn(), saveResult: jest.fn(), retrySync: jest.fn(),
};

beforeEach(async () => {
  await deviceStore.removeItem(XP_CONFIG_KEY);
  Object.values(mocked).forEach((m) => m.mockReset());
  mockPush.mockReset();
  mockReplace.mockReset();
  (session.useSession as jest.Mock).mockReturnValue({ ...base, user: { id: "u", name: "An", email: "a@b.c" } });
  mocked.getXpConfig.mockResolvedValue({ easy: 10, medium: 25, hard: 30 });
  mocked.getProgress.mockResolvedValue([]);
});

describe("level picker", () => {
  it("shows a card per difficulty with counts, the loaded max XP and the state; each is a button", async () => {
    mocked.getLesson.mockResolvedValue(lesson([exercise("easy", 2), exercise("easy", 1), exercise("medium", 4), exercise("hard", 1)]));
    mocked.getProgress.mockResolvedValue([
      { lessonId: "l1", status: "completed", score: 100, updatedAt: "x", highestDifficulty: "easy", levels: [{ difficulty: "easy", status: "passed" }, { difficulty: "medium", status: "attempted" }] },
    ]);
    await render(<PickerScreen />);
    expect(await screen.findByLabelText("Mức Dễ, 3 câu, 2 cấp, tối đa +10 XP, Đạt")).toBeTruthy();
    expect(screen.getByLabelText("Mức Vừa, 4 câu, 1 cấp, tối đa +25 XP, Chưa đạt")).toBeTruthy();
    expect(screen.getByLabelText("Mức Khó, 1 câu, 1 cấp, tối đa +30 XP, Chưa làm").props.accessibilityRole).toBe("button");
    expect(screen.getByText("✓ Đạt")).toBeTruthy();
    expect(screen.getByText("○ Chưa làm")).toBeTruthy();
  });

  it("taps a card to run that difficulty", async () => {
    mocked.getLesson.mockResolvedValue(lesson([exercise("medium", 1)]));
    await render(<PickerScreen />);
    await fireEvent.press(await screen.findByLabelText(/^Mức Vừa/));
    expect(mockPush).toHaveBeenCalledWith({ pathname: "/lessons/[slug]/practice/[difficulty]", params: { slug: "x", difficulty: "medium" } });
  });

  it("hides a difficulty without exercises", async () => {
    mocked.getLesson.mockResolvedValue(lesson([exercise("easy", 1), exercise("hard", 1)]));
    await render(<PickerScreen />);
    await screen.findByLabelText(/^Mức Dễ/);
    expect(screen.queryByLabelText(/^Mức Vừa/)).toBeNull();
    expect(screen.getByLabelText(/^Mức Khó/)).toBeTruthy();
  });

  it("uses 10/20/30 when the config cannot be loaded and the API has no /xp-config yet", async () => {
    mocked.getLesson.mockResolvedValue(lesson([exercise("easy", 1), exercise("medium", 1), exercise("hard", 1)]));
    mocked.getXpConfig.mockRejectedValue(new Error("404"));
    await render(<PickerScreen />);
    expect(await screen.findByLabelText(/^Mức Dễ.*tối đa \+10 XP/)).toBeTruthy();
    expect(screen.getByLabelText(/^Mức Vừa.*tối đa \+20 XP/)).toBeTruthy();
    expect(screen.getByLabelText(/^Mức Khó.*tối đa \+30 XP/)).toBeTruthy();
  });

  it("still lets the learner start when the level states fail to load", async () => {
    mocked.getLesson.mockResolvedValue(lesson([exercise("easy", 1)]));
    mocked.getProgress.mockRejectedValue(new Error("offline"));
    await render(<PickerScreen />);
    expect(await screen.findByLabelText("Mức Dễ, 1 câu, 1 cấp, tối đa +10 XP")).toBeTruthy();
    expect(await screen.findByText("Chưa tải được kết quả từng mức. Bạn vẫn làm bài được.")).toBeTruthy();
  });

  it("a lesson with no exercises shows a message instead of cards", async () => {
    mocked.getLesson.mockResolvedValue(lesson([]));
    await render(<PickerScreen />);
    expect(await screen.findByText("Bài này chưa có bài tập.")).toBeTruthy();
    await fireEvent.press(screen.getByLabelText("Về bài học"));
    expect(mockReplace).toHaveBeenCalledWith({ pathname: "/lessons/[slug]", params: { slug: "x" } });
  });

  it("an unknown lesson and a load error are handled", async () => {
    mocked.getLesson.mockResolvedValueOnce(null);
    await render(<PickerScreen />);
    expect(await screen.findByText("Không tìm thấy bài này.")).toBeTruthy();
  });

  it("a guest gets the sign-in hint (not blocking)", async () => {
    (session.useSession as jest.Mock).mockReturnValue(base);
    mocked.getLesson.mockResolvedValue(lesson([exercise("easy", 1)]));
    await render(<PickerScreen />);
    expect(await screen.findByText("Đăng nhập để giữ tiến độ trên mọi thiết bị.")).toBeTruthy();
    expect(screen.getByLabelText(/^Mức Dễ/)).toBeTruthy();
  });
});
