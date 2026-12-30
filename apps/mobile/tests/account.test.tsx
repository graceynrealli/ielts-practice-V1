import { fireEvent, render, screen } from "@testing-library/react-native";
import MeScreen from "../app/(tabs)/me";
import * as session from "../lib/session";
import type { Session } from "../lib/session";

jest.mock("../lib/api", () => ({
  api: {
    getRoadmap: jest.fn().mockResolvedValue({ track: "grammar", levels: [] }),
    getProgress: jest.fn().mockResolvedValue([]),
    getAttempts: jest.fn().mockResolvedValue([]),
    getStats: jest.fn().mockResolvedValue({ currentStreakDays: 0, longestStreakDays: 0 }),
  },
}));
jest.mock("expo-router", () => ({ Link: () => null, useRouter: () => ({ push: jest.fn() }), useFocusEffect: () => undefined }));
jest.mock("../lib/session", () => ({ useSession: jest.fn() }));

const base: Session = {
  ready: true, user: null, notice: null, dismissNotice: jest.fn(), error: null, busy: false,
  googleConfigured: true, mockEnabled: false, signInGoogle: jest.fn(), signInMock: jest.fn(), signOut: jest.fn(),
  saveStatus: "idle", pending: 0, markStarted: jest.fn(), saveResult: jest.fn(), retrySync: jest.fn(), savedCount: 0, refreshXp: jest.fn(),
};
const use = (over: Partial<Session>) => (session.useSession as jest.Mock).mockReturnValue({ ...base, ...over });

describe("account section", () => {
  it("guest: shows the sign-in button and calls it", async () => {
    use({});
    await render(<MeScreen />);
    await fireEvent.press(screen.getByLabelText("Đăng nhập bằng Google"));
    expect(base.signInGoogle).toHaveBeenCalled();
    expect(screen.queryByLabelText("Đăng nhập thử")).toBeNull();
  });

  it("guest without client id: shows a clear developer message instead of crashing", async () => {
    use({ googleConfigured: false });
    await render(<MeScreen />);
    expect(screen.getByText(/Chưa cấu hình đăng nhập Google/)).toBeTruthy();
  });

  it("dev mock: shows 'Đăng nhập thử'", async () => {
    use({ mockEnabled: true });
    await render(<MeScreen />);
    await fireEvent.press(screen.getByLabelText("Đăng nhập thử"));
    expect(base.signInMock).toHaveBeenCalled();
  });

  it("signed in: shows name, merge notice and sign-out", async () => {
    use({ user: { id: "u", email: "an@x.vn", name: "An" }, notice: "Đã gộp tiến độ của bạn: 2 bài." });
    await render(<MeScreen />);
    expect(screen.getByText("Xin chào, An")).toBeTruthy();
    expect(screen.getByText("Đã gộp tiến độ của bạn: 2 bài.")).toBeTruthy();
    await fireEvent.press(screen.getByLabelText("Đăng xuất"));
    expect(base.signOut).toHaveBeenCalled();
  });
});
