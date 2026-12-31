import { AccessibilityInfo, Platform } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import type { Lesson } from "@ielts/shared";
import LessonScreen from "../app/lessons/[slug]";
import { api } from "../lib/api";

const mockPush = jest.fn();
const mockReplace = jest.fn();
jest.mock("../lib/api", () => ({ api: { getRoadmap: jest.fn(), getLesson: jest.fn() } }));
jest.mock("expo-router", () => ({ Stack: { Screen: () => null }, useLocalSearchParams: () => ({ slug: "x" }), useRouter: () => ({ push: mockPush, replace: mockReplace }) }));

const long = "Câu dài để phần học đủ nặng. ".repeat(30);
const lesson = {
  id: "x", slug: "x", title: "Bài X", level: "A1", order: 1, version: 1, tracks: ["grammar"],
  sections: [
    { type: "text", title: "Khái niệm", body: long },
    { type: "text", title: "Cách dùng", body: long },
    { type: "text", title: "Lỗi hay gặp", body: long },
  ],
  exercises: [{ type: "mcq", id: "e1" }],
} as unknown as Lesson;

beforeEach(() => {
  mockPush.mockReset();
  mockReplace.mockReset();
  (api.getLesson as jest.Mock).mockResolvedValue(lesson);
});

describe("lesson stepper", () => {
  it("shows one segment at a time and moves with Tiếp / Quay lại", async () => {
    await render(<LessonScreen />);
    expect(await screen.findByRole("header", { name: "Khái niệm" })).toBeTruthy();
    expect(screen.queryByRole("header", { name: "Cách dùng" })).toBeNull();
    expect(screen.getByLabelText("← Quay lại").props.accessibilityState.disabled).toBe(true);

    await fireEvent.press(screen.getByLabelText("Tiếp theo →"));
    expect(screen.getByRole("header", { name: "Cách dùng" })).toBeTruthy();
    expect(screen.queryByRole("header", { name: "Khái niệm" })).toBeNull();

    await fireEvent.press(screen.getByLabelText("← Quay lại"));
    expect(screen.getByRole("header", { name: "Khái niệm" })).toBeTruthy();
  });

  it("marks pills done, current and todo and jumps when a pill is tapped", async () => {
    await render(<LessonScreen />);
    await screen.findByRole("header", { name: "Khái niệm" });
    await fireEvent.press(screen.getByLabelText("Tiếp theo →"));
    expect(screen.getByLabelText("Phần 1: Khái niệm, đã xem")).toBeTruthy();
    expect(screen.getByLabelText("Phần 2: Cách dùng, đang xem")).toBeTruthy();
    expect(screen.getByLabelText("Phần 3: Lỗi hay gặp, chưa xem")).toBeTruthy();
    await fireEvent.press(screen.getByLabelText("Phần 3: Lỗi hay gặp, chưa xem"));
    expect(screen.getByLabelText("Phần 3: Lỗi hay gặp, đang xem")).toBeTruthy();
  });

  it("last step is Bài tập and opens practice", async () => {
    await render(<LessonScreen />);
    await screen.findByRole("header", { name: "Khái niệm" });
    expect(screen.queryByLabelText("Luyện tập")).toBeNull();
    await fireEvent.press(screen.getByLabelText("Phần 4: Bài tập, chưa xem"));
    expect(screen.getByText("Sẵn sàng làm bài tập?")).toBeTruthy();
    expect(screen.queryByLabelText("Tiếp theo →")).toBeNull();
    await fireEvent.press(screen.getByLabelText("Luyện tập"));
    expect(mockPush).toHaveBeenCalledWith({ pathname: "/lessons/[slug]/practice", params: { slug: "x" } });
  });

  it("last step without exercises offers Về lộ trình instead of a dead button", async () => {
    (api.getLesson as jest.Mock).mockResolvedValue({ ...lesson, exercises: [] });
    await render(<LessonScreen />);
    await screen.findByRole("header", { name: "Khái niệm" });
    await fireEvent.press(screen.getByLabelText("Phần 3: Lỗi hay gặp, chưa xem"));
    const button = screen.getByLabelText("Về lộ trình");
    expect(button.props.accessibilityState.disabled).toBeFalsy();
    await fireEvent.press(button);
    expect(mockReplace).toHaveBeenCalledWith("/roadmap");
  });

  it("keeps the lesson title outside the scrolling content", async () => {
    await render(<LessonScreen />);
    const title = await screen.findByRole("header", { name: "Bài X" });
    for (let node = title.parent; node; node = node.parent) expect(node.type).not.toBe("RCTScrollView");
  });

  it("announces step changes on iOS", async () => {
    const original = Platform.OS;
    Platform.OS = "ios";
    const announce = jest.spyOn(AccessibilityInfo, "announceForAccessibility").mockImplementation(() => undefined);
    try {
      await render(<LessonScreen />);
      await screen.findByRole("header", { name: "Khái niệm" });
      announce.mockClear();
      await fireEvent.press(screen.getByLabelText("Tiếp theo →"));
      expect(announce).toHaveBeenCalledWith("Phần 2/4: Cách dùng");
    } finally {
      Platform.OS = original;
      announce.mockRestore();
    }
  });
});
