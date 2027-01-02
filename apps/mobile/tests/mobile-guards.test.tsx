import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { GAME_START_TEXT, type Exercise, type Roadmap } from "@ielts/shared";
import { Alert, BackHandler } from "react-native";
import MemoryScreen from "../app/games/memory";
import GamesScreen from "../app/(tabs)/games";
import RoadmapScreen from "../app/(tabs)/roadmap";
import { PracticeShell } from "../components/practice/practice-shell";
import { api } from "../lib/api";
import { COURSE_GUEST_KEY } from "../lib/course-progress";
import { performLogout } from "../lib/logout-flow";
import * as session from "../lib/session";
import { memoryStore } from "./helpers";

const mockBack = jest.fn();
const mockScreenOptions = jest.fn();
jest.mock("../lib/api", () => ({ api: { startMemoryRound: jest.fn(), getRoadmap: jest.fn(), getProgress: jest.fn().mockResolvedValue([]), getCourseDecks: jest.fn(), getFirstWin: jest.fn().mockResolvedValue(null) } }));
jest.mock("../lib/session", () => ({ useSession: jest.fn() }));
jest.mock("../components/account-section", () => {
  const { Text } = jest.requireActual("react-native");
  return { AccountSection: () => <Text>account</Text> };
});
jest.mock("expo-router", () => ({
  Stack: { Screen: ({ options }: { options: unknown }) => { mockScreenOptions(options); return null; } },
  useRouter: () => ({ back: mockBack, canGoBack: () => true, replace: jest.fn(), push: jest.fn() }),
  useFocusEffect: () => undefined,
}));

const asSession = (value: object) => (session.useSession as jest.Mock).mockReturnValue({ ready: true, user: null, refreshXp: jest.fn(), ...value });
const startMemoryRound = api.startMemoryRound as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
  asSession({});
});

describe("logout and guest course progress", () => {
  const course = JSON.stringify([{ lessonId: "a-1", cardsDone: true, passed: [] }]);
  const deps = (store: ReturnType<typeof memoryStore>, confirm: boolean) => ({
    store, send: jest.fn(), confirmUnsent: jest.fn(async () => confirm), revoke: jest.fn(async () => {}), clearTokens: jest.fn(async () => {}),
  });

  it("warns before erasing it and keeps it when the learner stays", async () => {
    const store = memoryStore({ [COURSE_GUEST_KEY]: course });
    const d = deps(store, false);
    expect(await performLogout(d)).toBe("cancelled");
    expect(d.confirmUnsent).toHaveBeenCalledWith(1);
    expect(store.data.has(COURSE_GUEST_KEY)).toBe(true);
  });

  it("clears it on logout", async () => {
    const store = memoryStore({ [COURSE_GUEST_KEY]: course });
    expect(await performLogout(deps(store, true))).toBe("done");
    expect(store.data.has(COURSE_GUEST_KEY)).toBe(false);
  });
});

describe("Lật thẻ route", () => {
  it("asks a guest to sign in and does not deal", async () => {
    await render(<MemoryScreen />);
    expect(screen.getByText("Đăng nhập để chơi và nhận XP.")).toBeTruthy();
    expect(startMemoryRound).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByLabelText("Đóng"));
    expect(mockBack).toHaveBeenCalled();
  });

  it("can be closed while loading and after a failed load", async () => {
    asSession({ user: { id: "u1" } });
    startMemoryRound.mockReturnValueOnce(new Promise(() => {}));
    const { unmount } = await render(<MemoryScreen />);
    expect(screen.getByLabelText("Đóng")).toBeTruthy();
    await unmount();
    startMemoryRound.mockRejectedValueOnce(new Error("offline"));
    await render(<MemoryScreen />);
    expect(await screen.findByLabelText("Thử lại")).toBeTruthy();
    expect(screen.getByLabelText("Đóng")).toBeTruthy();
  });

  it("blocks swipe-back only once the ván has started", async () => {
    asSession({ user: { id: "u1" } });
    const card = (cardId: string, side: "word" | "meaning") => ({ cardId, wordId: "w1", side, text: cardId });
    startMemoryRound.mockResolvedValue({ roundId: "r1", style: "table", boards: [[card("apple", "word"), card("táo", "meaning")]] });
    await render(<MemoryScreen />);
    const solo = await screen.findByLabelText(GAME_START_TEXT.solo);
    expect(mockScreenOptions).toHaveBeenLastCalledWith({ gestureEnabled: true });
    await fireEvent.press(solo);
    expect(mockScreenOptions).toHaveBeenLastCalledWith({ gestureEnabled: false });
  });
});

describe("games tab", () => {
  it("shows neither the guest view nor the games before the session is known", async () => {
    asSession({ ready: false });
    await render(<GamesScreen />);
    expect(screen.queryByText("Đăng nhập để chơi và nhận XP.")).toBeNull();
    expect(screen.queryByText("account")).toBeNull();
  });
});

describe("roadmap hint", () => {
  const HINT = "Chọn một bài để bắt đầu học.";
  it("is hidden when loading failed and shown with lessons", async () => {
    (api.getRoadmap as jest.Mock).mockRejectedValueOnce(new Error("offline"));
    const roadmap: Roadmap = { track: "grammar", levels: [{ level: "A1", lessons: [{ id: "a", slug: "a", title: "Bài một", order: 1 }] }] };
    (api.getRoadmap as jest.Mock).mockResolvedValue(roadmap);
    await render(<RoadmapScreen />);
    const retry = await screen.findByLabelText("Thử lại");
    expect(screen.queryByText(HINT)).toBeNull();
    await fireEvent.press(retry);
    expect(await screen.findByText(HINT)).toBeTruthy();
  });
});

describe("leaving a practice run", () => {
  const exercises = [{ type: "choice", difficulty: "easy", title: "Cấp", instruction: "Chọn.", items: [{ prompt: "p", options: ["right", "wrong"], answer: 0, explanation: "e" }] }] as unknown as Exercise[];
  const setup = async () => {
    const onExit = jest.fn();
    const onRunningChange = jest.fn();
    await render(<PracticeShell exercises={exercises} difficulty="easy" xp={null} onOtherLevel={jest.fn()} hasNext={false} onNext={jest.fn()} onRoadmap={jest.fn()} onExit={onExit} onRunningChange={onRunningChange} />);
    return { onExit, onRunningChange };
  };

  it("asks before the ✕ leaves, and reports the run", async () => {
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    const { onExit, onRunningChange } = await setup();
    expect(onRunningChange).not.toHaveBeenCalledWith(true);
    await fireEvent.press(screen.getByLabelText("Bắt đầu"));
    expect(onRunningChange).toHaveBeenLastCalledWith(true);
    await fireEvent.press(screen.getByLabelText("Thoát, chọn lại mức"));
    expect(onExit).not.toHaveBeenCalled();
    await act(async () => { alert.mock.calls[0]?.[2]?.find((b) => b.style === "destructive")?.onPress?.(); });
    expect(onExit).toHaveBeenCalledTimes(1);
    alert.mockRestore();
  });

  it("asks on the Android back button mid-run", async () => {
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    const back = jest.spyOn(BackHandler, "addEventListener");
    await setup();
    await fireEvent.press(screen.getByLabelText("Bắt đầu"));
    let handled: boolean | null | undefined;
    await act(async () => { handled = back.mock.calls.at(-1)?.[1](undefined as never); });
    expect(handled).toBe(true);
    expect(alert).toHaveBeenCalled();
    alert.mockRestore();
    back.mockRestore();
  });
});
