import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import type { Roadmap } from "@ielts/shared";
import { api } from "../lib/api";
import RoadmapScreen from "../app/(tabs)/roadmap";
import MeScreen from "../app/(tabs)/me";

jest.mock("../lib/api", () => ({ api: { getRoadmap: jest.fn(), getLesson: jest.fn(), getProgress: jest.fn().mockResolvedValue([]), getAttempts: jest.fn().mockResolvedValue([]), getStats: jest.fn().mockResolvedValue({ currentStreakDays: 0, longestStreakDays: 0 }) } }));
jest.mock("expo-router", () => {
  const { Text } = jest.requireActual("react-native");
  return { Link: ({ children }: { children: string }) => <Text>{children}</Text>, Stack: { Screen: () => null }, useLocalSearchParams: () => ({ slug: "x" }), useRouter: () => ({ push: jest.fn() }), useFocusEffect: () => undefined };
});

const getRoadmap = api.getRoadmap as jest.Mock;

describe("tabs", () => {
  beforeEach(() => getRoadmap.mockReset());

  it("shows the Vietnamese title on the Của tôi screen", async () => {
    getRoadmap.mockResolvedValue({ track: "grammar", levels: [] });
    await render(<MeScreen />);
    expect(screen.getByText("Của tôi")).toBeTruthy();
  });

  it("shows six levels and lessons", async () => {
    const roadmap: Roadmap = { track: "grammar", levels: [{ level: "A1", lessons: [{ id: "a", slug: "a", title: "Bài một", order: 1 }] }] };
    getRoadmap.mockResolvedValue(roadmap);
    await render(<RoadmapScreen />);
    expect(await screen.findByText("Bài một")).toBeTruthy();
    expect(screen.getByText("C2 · Thành thạo")).toBeTruthy();
    expect(screen.getAllByText("Đang soạn")).toHaveLength(5);
  });

  it("shows one message for an empty tab and switches tabs", async () => {
    getRoadmap.mockResolvedValue({ track: "ielts", levels: [] });
    await render(<RoadmapScreen />);
    await fireEvent.press(screen.getByLabelText("IELTS"));
    expect(await screen.findByText("IELTS: đang soạn")).toBeTruthy();
    expect(getRoadmap).toHaveBeenLastCalledWith("ielts");
  });

  it("shows an error and retries", async () => {
    getRoadmap.mockRejectedValueOnce(new Error("boom")).mockResolvedValue({ track: "grammar", levels: [] });
    await render(<RoadmapScreen />);
    await fireEvent.press(await screen.findByLabelText("Thử lại"));
    await waitFor(() => expect(screen.getByText("Ngữ pháp: đang soạn")).toBeTruthy());
    expect(getRoadmap).toHaveBeenCalledTimes(2);
  });
});
