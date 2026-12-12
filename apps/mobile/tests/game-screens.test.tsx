import { fireEvent, render, screen } from "@testing-library/react-native";
import type { AttemptSummary, HistoryItem, ProgressEntry, Roadmap } from "@ielts/shared";
import { StreakChip } from "../components/app-header";
import { HistoryList, isPass } from "../components/me/history-list";
import { StatCards, statValues } from "../components/me/stat-cards";
import { WeekCard } from "../components/me/week-card";
import { LevelSection } from "../components/level-section";
import type { AsyncState } from "../lib/use-async";

const mockPush = jest.fn();
jest.mock("expo-router", () => ({ useRouter: () => ({ push: mockPush }), useFocusEffect: () => undefined }));

const ready = <T,>(data: T): AsyncState<T> => ({ status: "ready", data });
const roadmap: Roadmap = {
  track: "grammar",
  levels: [{ level: "A1", lessons: [{ id: "l1", slug: "one", title: "Bài một", order: 1 }, { id: "l2", slug: "two", title: "Bài hai", order: 2 }, { id: "l3", slug: "three", title: "Bài ba", order: 3 }] }],
};
const done = (id: string, score: number): ProgressEntry => ({ lessonId: id, status: "completed", score, updatedAt: "2026-12-01T00:00:00Z" });

beforeEach(() => mockPush.mockReset());

describe("path (LevelSection)", () => {
  const row = { level: "A1" as const, lessons: roadmap.levels[0]?.lessons ?? [] };
  const progress = new Map([["l1", done("l1", 100)]]);

  it("done node, current node with bubble, todo node; tapping opens the lesson", async () => {
    await render(<LevelSection row={row} progress={progress} currentId="l2" currentKind="start" width={390} />);
    expect(screen.getByLabelText("Bài: Bài một, Hoàn thành, Cao nhất: 100%")).toBeTruthy();
    expect(screen.getByText("BẮT ĐẦU")).toBeTruthy();
    expect(screen.getByLabelText("Bài: Bài hai, Chưa học, bài tiếp theo")).toBeTruthy();
    expect(screen.getByLabelText("Bài: Bài ba, Chưa học")).toBeTruthy();
    await fireEvent.press(screen.getByLabelText("Bài: Bài ba, Chưa học"));
    expect(mockPush).toHaveBeenCalledWith({ pathname: "/lessons/[slug]", params: { slug: "three" } });
  });

  it("bubble says HỌC TIẾP when the lesson was started, and is absent without progress", async () => {
    const { unmount } = await render(<LevelSection row={row} progress={progress} currentId="l2" currentKind="continue" width={390} />);
    expect(screen.getByText("HỌC TIẾP")).toBeTruthy();
    await unmount();
    await render(<LevelSection row={row} progress={null} currentId="l2" width={390} />);
    expect(screen.queryByText("BẮT ĐẦU")).toBeNull();
  });
});

describe("Của tôi pieces", () => {
  it("statValues: numbers when ready, dashes when loading or failed", () => {
    const [streak, lessons, best] = statValues(ready(4), ready<[Roadmap, ProgressEntry[]]>([roadmap, [done("l1", 80), done("l2", 100)]]));
    expect([streak.value, lessons.value, best.value]).toEqual(["4", "2/3", "100%"]);
    const [s2, l2, b2] = statValues({ status: "error" }, { status: "loading" });
    expect([s2.value, l2.value, b2.value]).toEqual(["–", "–", "–"]);
  });

  it("StatCards reads as '3 ngày liên tiếp'", async () => {
    await render(<StatCards streak={ready(3)} progress={ready<[Roadmap, ProgressEntry[]]>([roadmap, []])} />);
    expect(screen.getByText("3 ngày liên tiếp")).toBeTruthy();
    expect(screen.getByLabelText("Bài đã xong: 0 trên 3")).toBeTruthy();
    expect(screen.getByLabelText("Điểm cao nhất: chưa có")).toBeTruthy();
  });

  it("WeekCard lists the days with attempts; hidden on error", async () => {
    const attempts: AttemptSummary[] = [{ id: "a", lessonId: "l1", score: 100, createdAt: "2026-12-07T05:00:00Z", difficulty: null, xpAwarded: 0 }];
    const now = new Date("2026-12-10T03:00:00Z");
    const { unmount } = await render(<WeekCard attempts={ready(attempts)} now={now} />);
    expect(screen.getByLabelText("Tuần này: đã học T2")).toBeTruthy();
    await unmount();
    await render(<WeekCard attempts={{ status: "error" }} now={now} />);
    expect(screen.queryByText("Tuần này")).toBeNull();
  });

  it("history rows show Đạt / Chưa đạt with words, not colour only", async () => {
    expect(isPass(100)).toBe(true);
    expect(isPass(99)).toBe(false);
    const items: HistoryItem[] = [
      { id: "1", title: "Bài một", score: 100, when: "hôm nay", href: "/lessons/one", difficulty: null, xpAwarded: 0 },
      { id: "2", title: "Bài hai", score: 60, when: "hôm qua", href: "/lessons/two", difficulty: null, xpAwarded: 0 },
    ];
    await render(<HistoryList items={items} startSlug={null} />);
    expect(screen.getByText("✓ Đạt")).toBeTruthy();
    expect(screen.getByText("Chưa đạt")).toBeTruthy();
    expect(screen.getByLabelText("Bài hai, 60 phần trăm, chưa đạt, hôm qua")).toBeTruthy();
  });
});

describe("header streak chip", () => {
  it("shows the day count with a spoken label, nothing at zero", async () => {
    const { unmount } = await render(<StreakChip days={4} />);
    expect(screen.getByLabelText("Chuỗi ngày học: 4 ngày liên tiếp")).toBeTruthy();
    await unmount();
    await render(<StreakChip days={0} />);
    expect(screen.queryByRole("summary")).toBeNull();
  });
});
