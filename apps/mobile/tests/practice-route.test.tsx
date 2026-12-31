import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import type { Lesson } from "@ielts/shared";
import RunScreen from "../app/lessons/[slug]/practice/[difficulty]";
import { api } from "../lib/api";
import * as session from "../lib/session";

const mockBack = jest.fn();
const mockReplace = jest.fn();
const mockDismissTo = jest.fn();
const mockPush = jest.fn();
let mockDifficulty = "medium";
jest.mock("../lib/api", () => ({ api: { getLesson: jest.fn(), getRoadmap: jest.fn() } }));
jest.mock("../lib/session", () => ({ useSession: jest.fn() }));
jest.mock("expo-crypto", () => ({ randomUUID: () => "11111111-1111-4111-8111-111111111111" }));
jest.mock("../components/practice/save-notice", () => ({ SaveNotice: () => null }));
jest.mock("expo-router", () => ({
  Stack: { Screen: () => null },
  useLocalSearchParams: () => ({ slug: "x", difficulty: mockDifficulty }),
  useRouter: () => ({ back: mockBack, canGoBack: () => true, replace: mockReplace, push: mockPush, dismissTo: mockDismissTo }),
}));

const choice = (difficulty: string, prompt: string) => ({
  type: "choice", difficulty, title: `Cấp ${prompt}`, instruction: "Chọn.",
  items: [{ prompt, options: ["right", "wrong"], answer: 0, explanation: "e" }],
});
const lesson = {
  id: "l1", slug: "x", title: "Bài X", level: "A1", order: 1, version: 1, tracks: ["grammar"], sections: [],
  exercises: [choice("easy", "e1"), choice("medium", "m1"), choice("medium", "m2"), choice("hard", "h1")],
} as unknown as Lesson;

const markStarted = jest.fn();
const saveResult = jest.fn();
const asSession = () => (session.useSession as jest.Mock).mockReturnValue({ markStarted, saveResult });

beforeEach(() => {
  mockDifficulty = "medium";
  [mockBack, mockReplace, mockDismissTo, mockPush, markStarted, saveResult].forEach((m) => m.mockReset());
  saveResult.mockResolvedValue({ kind: "got", xpAwarded: 20, firstPass: true });
  (api.getLesson as jest.Mock).mockResolvedValue(lesson);
  (api.getRoadmap as jest.Mock).mockRejectedValue(new Error("offline"));
  asSession();
});

describe("practice by difficulty", () => {
  it("runs only the chosen difficulty and saves answers under the original exercise index", async () => {
    await render(<RunScreen />);
    await fireEvent.press(await screen.findByLabelText("Bắt đầu"));
    expect(screen.getByText(/^Cấp 1\/2/)).toBeTruthy(); // 2 exercises of this difficulty, not 4
    for (const last of [false, true]) {
      await fireEvent.press(screen.getByLabelText("right"));
      await fireEvent.press(screen.getByLabelText("Kiểm tra"));
      await fireEvent.press(screen.getByLabelText("Xong cấp này"));
      await fireEvent.press(screen.getByLabelText(last ? "Xem kết quả" : "Sang cấp tiếp"));
      if (!last) await fireEvent.press(screen.getByLabelText("Bắt đầu"));
    }
    await waitFor(() => expect(saveResult).toHaveBeenCalledTimes(1));
    const input = saveResult.mock.calls[0]?.[0] as { difficulty: string; answers: Record<string, unknown>; passed: boolean; completes: boolean };
    expect(input).toMatchObject({ lessonId: "l1", difficulty: "medium", passed: true, completes: true });
    expect(Object.keys(input.answers)).toEqual(["1:0", "2:0"]);
    expect(markStarted).toHaveBeenCalledWith("l1");
    expect(await screen.findByText("Xong mức Vừa!")).toBeTruthy();
    expect(await screen.findByText("+20 XP")).toBeTruthy();
    await fireEvent.press(screen.getByLabelText("Chọn mức khác"));
    expect(mockBack).toHaveBeenCalled();
  });

  it("a difficulty that is not easy, medium or hard shows a message and a way back to the picker", async () => {
    mockDifficulty = "extreme";
    await render(<RunScreen />);
    expect(await screen.findByText("Mức này chưa có bài tập.")).toBeTruthy();
    await fireEvent.press(screen.getByLabelText("Chọn mức khác"));
    expect(mockReplace).toHaveBeenCalledWith({ pathname: "/lessons/[slug]/practice", params: { slug: "x" } });
    expect(saveResult).not.toHaveBeenCalled();
    expect(markStarted).not.toHaveBeenCalled();
  });

  it("a difficulty the lesson has no exercise for is the same message", async () => {
    (api.getLesson as jest.Mock).mockResolvedValue({ ...lesson, exercises: [choice("easy", "e1")] });
    await render(<RunScreen />);
    expect(await screen.findByText("Mức này chưa có bài tập.")).toBeTruthy();
  });

  it("Bài tiếp theo clears the picker from the back stack, then opens the next lesson", async () => {
    (api.getRoadmap as jest.Mock).mockResolvedValue({
      track: "grammar", levels: [{ level: "A1", lessons: [{ id: "l1", slug: "x", title: "X", order: 1 }, { id: "l2", slug: "y", title: "Y", order: 2 }] }],
    });
    await render(<RunScreen />);
    await fireEvent.press(await screen.findByLabelText("Bắt đầu"));
    for (const last of [false, true]) {
      await fireEvent.press(screen.getByLabelText("right"));
      await fireEvent.press(screen.getByLabelText("Kiểm tra"));
      await fireEvent.press(screen.getByLabelText("Xong cấp này"));
      await fireEvent.press(screen.getByLabelText(last ? "Xem kết quả" : "Sang cấp tiếp"));
      if (!last) await fireEvent.press(screen.getByLabelText("Bắt đầu"));
    }
    await fireEvent.press(await screen.findByLabelText("Bài tiếp theo"));
    expect(mockDismissTo).toHaveBeenCalledWith("/roadmap");
    expect(mockPush).toHaveBeenCalledWith({ pathname: "/lessons/[slug]", params: { slug: "y" } });
    expect(mockReplace).not.toHaveBeenCalled();
  });
});
