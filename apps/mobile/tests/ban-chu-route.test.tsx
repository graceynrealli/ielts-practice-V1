import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { BAN_CHU } from "@ielts/shared";
import BanChuRoute from "../app/games/ban-chu";
import { deviceStore } from "../lib/storage";
import { BanChuEntry } from "../components/games/ban-chu/entry-card";

const mockApi = { startBanChuRound: jest.fn(), completeBanChuRound: jest.fn(), getBanChuConfig: jest.fn() };
let mockUser: object | null = { name: "Hoa" };
let mockScore = 0;
const mockRefreshXp = jest.fn();
jest.mock("../lib/api", () => ({ api: new Proxy({}, { get: (_t, key: string) => mockApi[key as keyof typeof mockApi] }) }));
jest.mock("../lib/session", () => ({ useSession: () => ({ ready: true, user: mockUser, savedCount: 0, refreshXp: mockRefreshXp }) }));
jest.mock("../components/account-section", () => ({ AccountSection: () => { const { Text: T } = jest.requireActual("react-native"); return <T>Đăng nhập Google</T>; } }));
jest.mock("expo-router", () => ({ useRouter: () => ({ canGoBack: () => true, back: jest.fn(), replace: jest.fn(), push: jest.fn() }), Stack: { Screen: () => null } }));
// The court has its own tests; here a press ends the ván.
jest.mock("../components/games/ban-chu/game", () => ({
  BanChuGame: ({ onEnd }: { onEnd: (end: object) => void }) => {
    const { Pressable: P, Text: T } = jest.requireActual("react-native");
    return <P onPress={() => onEnd({ phase: "over", lives: 0, score: mockScore, hits: 0, shots: 0, bestCombo: 0, missed: [], correctWordIds: [], seenWordIds: [] })}><T>Kết thúc ván</T></P>;
  },
}));

const round = (id: string) => ({ roundId: id, game: "banchu", words: [] });
const saved = (xp: number) => ({ roundId: "r", wordsCounted: xp, xpEarned: xp, xpAwarded: xp, xpMaxPerRound: 8, dailyXpToday: xp, dailyCap: 20 });
const press = (text: string) => act(async () => { await fireEvent.press(screen.getByText(text)); });
const playOnce = async () => {
  await press("Kết thúc ván");
};

beforeEach(() => {
  mockUser = { name: "Hoa" };
  mockScore = 0;
  Object.values(mockApi).forEach((f) => f.mockReset());
  mockRefreshXp.mockReset();
});

it("hands the ván in and shows the XP", async () => {
  mockApi.startBanChuRound.mockResolvedValue(round("a"));
  mockApi.completeBanChuRound.mockResolvedValue(saved(3));
  await render(<BanChuRoute />);
  await press("▶ Oánh solo");
  await playOnce();
  expect(screen.getByText("+3 XP (3/20 hôm nay)")).toBeTruthy();
  expect(mockApi.completeBanChuRound).toHaveBeenCalledWith("a", expect.objectContaining({ supportsConfiguredXp: true }));
  expect(mockRefreshXp).toHaveBeenCalledTimes(1);
});

it("ignores a late answer for the ván before", async () => {
  let answerFirst: (value: object) => void = () => undefined;
  mockApi.startBanChuRound.mockResolvedValueOnce(round("a")).mockResolvedValueOnce(round("b"));
  mockApi.completeBanChuRound.mockImplementationOnce(() => new Promise((resolve) => { answerFirst = resolve; })).mockResolvedValueOnce(saved(2));
  await render(<BanChuRoute />);
  await press("▶ Oánh solo");
  await playOnce();
  await press("Chơi lại");
  await playOnce();
  await act(async () => { answerFirst(saved(7)); });
  expect(screen.getByText("+2 XP (2/20 hôm nay)")).toBeTruthy();
});

it("offers signing in when the session ended during the ván", async () => {
  mockApi.startBanChuRound.mockResolvedValue(round("a"));
  mockApi.completeBanChuRound.mockImplementation(async () => { mockUser = null; throw Object.assign(new Error("x"), { status: 401 }); });
  await render(<BanChuRoute />);
  await press("▶ Oánh solo");
  await playOnce();
  expect(screen.getByText("Đăng nhập Google")).toBeTruthy();
});

it("shows the entry only while the game is on", async () => {
  mockApi.getBanChuConfig.mockResolvedValueOnce({ enabled: false });
  const off = await render(<BanChuEntry />);
  await act(async () => undefined);
  expect(screen.queryByText("Chơi Bắn chữ")).toBeNull();
  await off.unmount();
  mockApi.getBanChuConfig.mockResolvedValueOnce({ enabled: true });
  await render(<BanChuEntry />);
  await act(async () => undefined);
  expect(screen.getByText("Chơi Bắn chữ")).toBeTruthy();
});

it("shows the score record kept on this device", async () => {
  mockApi.startBanChuRound.mockResolvedValue(round("a"));
  mockApi.completeBanChuRound.mockResolvedValue(saved(1));
  await render(<BanChuRoute />);
  await press("▶ Oánh solo");
  await playOnce();
  await act(async () => undefined);
  expect(screen.getByText("Hết tim!")).toBeTruthy();
  expect(screen.getByText("Kỷ lục: 0")).toBeTruthy();
});

it("announces a new record, then keeps it for the next ván", async () => {
  mockApi.startBanChuRound.mockResolvedValue(round("a"));
  mockApi.completeBanChuRound.mockResolvedValue(saved(1));
  mockScore = 120;
  await render(<BanChuRoute />);
  await press("▶ Oánh solo");
  await playOnce();
  await act(async () => undefined);
  expect(screen.getByText("Kỷ lục mới: 120!")).toBeTruthy();
  mockScore = 50;
  await press("Chơi lại");
  await playOnce();
  await act(async () => undefined);
  expect(screen.getByText("Kỷ lục: 120")).toBeTruthy();
});

it("shows this device's record before a ván", async () => {
  await deviceStore.setItem(BAN_CHU.recordKey, "120");
  await render(<BanChuRoute />);
  expect(await screen.findByText(/Kỷ lục: 120/)).toBeTruthy();
});
