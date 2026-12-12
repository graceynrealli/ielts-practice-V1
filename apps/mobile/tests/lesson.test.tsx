import { render, screen } from "@testing-library/react-native";
import type { Lesson } from "@ielts/shared";
import LessonScreen from "../app/lessons/[slug]";
import { api } from "../lib/api";

jest.mock("../lib/api", () => ({ api: { getRoadmap: jest.fn(), getLesson: jest.fn() } }));
jest.mock("expo-router", () => ({ Stack: { Screen: () => null }, useLocalSearchParams: () => ({ slug: "x" }), useRouter: () => ({ push: jest.fn() }) }));

const lesson = {
  id: "x", slug: "x", title: "Bài X", level: "A1", order: 1, version: 1, tracks: ["grammar"],
  sections: [
    { type: "text", title: "Ý chính", body: "Dùng **am** với I" },
    { type: "table", headers: ["A", "B"], rows: [["1", "2"]] },
    { type: "example", en: "I am happy", vi: "Tôi vui", note: "ghi chú" },
    { type: "tip", kind: "warning", body: "Cẩn thận" },
  ],
  exercises: [],
} as unknown as Lesson;

describe("lesson screen", () => {
  it("renders the four section types and hides practice when not available", async () => {
    (api.getLesson as jest.Mock).mockResolvedValue(lesson);
    await render(<LessonScreen />);
    expect(await screen.findByText("Ý chính")).toBeTruthy();
    expect(screen.getByText("am")).toBeTruthy();
    expect(screen.getByText("I am happy")).toBeTruthy();
    expect(screen.getByText("Cẩn thận")).toBeTruthy();
    expect(screen.getByText("B")).toBeTruthy();
    expect(screen.queryByLabelText("Làm bài tập")).toBeNull();
  });

  it("shows not-found for a missing lesson", async () => {
    (api.getLesson as jest.Mock).mockResolvedValue(null);
    await render(<LessonScreen />);
    expect(await screen.findByText("Không tìm thấy bài học.")).toBeTruthy();
  });
});
