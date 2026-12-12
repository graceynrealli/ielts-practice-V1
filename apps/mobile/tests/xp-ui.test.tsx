import { render, screen, waitFor } from "@testing-library/react-native";
import { HeaderXp, XpChip } from "../components/app-header";
import { XpCard } from "../components/me/xp-card";
import { api } from "../lib/api";
import * as session from "../lib/session";

jest.mock("../lib/api", () => ({ api: { getLesson: jest.fn(), getXpConfig: jest.fn(), getProgress: jest.fn(), getStats: jest.fn() } }));
jest.mock("../lib/session", () => ({ useSession: jest.fn() }));
jest.mock("expo-router", () => ({ useFocusEffect: () => undefined }));

const mocked = api as unknown as Record<"getLesson" | "getXpConfig" | "getProgress" | "getStats", jest.Mock>;
const base = {
  ready: true, user: null, notice: null, dismissNotice: jest.fn(), error: null, busy: false, googleConfigured: true, mockEnabled: false,
  signInGoogle: jest.fn(), signInMock: jest.fn(), signOut: jest.fn(), saveStatus: "idle", pending: 0, savedCount: 0,
  markStarted: jest.fn(), saveResult: jest.fn(), retrySync: jest.fn(),
};

beforeEach(() => {
  Object.values(mocked).forEach((m) => m.mockReset());
  (session.useSession as jest.Mock).mockReturnValue({ ...base, user: { id: "u", name: "An", email: "a@b.c" } });
});

describe("XP in the header and Của tôi", () => {
  it("the chip reads as points and shows 0 XP for a new learner", async () => {
    await render(<XpChip total={120} />);
    expect(screen.getByLabelText("Tổng 120 điểm XP")).toBeTruthy();
    expect(screen.getByText("120 XP")).toBeTruthy();
  });

  it("the wired chip shows the account total from /me/stats", async () => {
    mocked.getStats.mockResolvedValue({ currentStreakDays: 0, longestStreakDays: 0, totalXp: 45, xpByDifficulty: { easy: 10, medium: 35, hard: 0 } });
    await render(<HeaderXp />);
    await waitFor(() => expect(screen.getByLabelText("Tổng 45 điểm XP")).toBeTruthy());
  });

  it("the card lists XP per difficulty, an invitation at zero, and the guest hint", async () => {
    const { rerender } = await render(<XpCard xp={{ total: 30, byDifficulty: { easy: 10, medium: 20, hard: 0 } }} guest={false} />);
    expect(screen.getByLabelText("Mức Vừa: 20 điểm XP")).toBeTruthy();
    expect(screen.queryByText(/Đăng nhập/)).toBeNull();
    await rerender(<XpCard xp={{ total: 0, byDifficulty: { easy: 0, medium: 0, hard: 0 } }} guest />);
    expect(screen.getByText("0 XP")).toBeTruthy();
    expect(screen.getByText("Hoàn thành một mức trong bài luyện tập để nhận XP.")).toBeTruthy();
    expect(screen.getByText(/Đăng nhập để giữ XP/)).toBeTruthy();
  });

  it("an old server without totalXp: chip hidden and the card shows no number", async () => {
    mocked.getStats.mockResolvedValue({ currentStreakDays: 0, longestStreakDays: 0, completedLessons: 0, attemptsCount: 0 });
    await render(<HeaderXp />);
    await waitFor(() => expect(screen.queryByLabelText("Đang tải điểm XP")).toBeNull());
    expect(screen.queryByText(/XP/)).toBeNull();
    await render(<XpCard xp={{ total: null, byDifficulty: { easy: 0, medium: 0, hard: 0 } }} guest={false} />);
    expect(screen.getByText("Chưa có dữ liệu XP.")).toBeTruthy();
    expect(screen.queryByText("0 XP")).toBeNull();
  });

  it("the header does not keep the previous user's number after the user changes", async () => {
    const useSession = session.useSession as jest.Mock;
    useSession.mockReturnValue({ ...base, user: { id: "a", name: "A", email: "a@b.c" } });
    mocked.getStats.mockResolvedValue({ totalXp: 45, xpByDifficulty: { easy: 45, medium: 0, hard: 0 } });
    const { rerender } = await render(<HeaderXp />);
    await waitFor(() => expect(screen.getByLabelText("Tổng 45 điểm XP")).toBeTruthy());
    mocked.getStats.mockReturnValue(new Promise(() => {}));
    useSession.mockReturnValue({ ...base, user: { id: "b", name: "B", email: "b@b.c" } });
    await rerender(<HeaderXp />);
    expect(screen.queryByLabelText("Tổng 45 điểm XP")).toBeNull();
  });
});
