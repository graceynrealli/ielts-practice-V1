import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { BAN_CHU } from "@ielts/shared";
import { BanChuGame } from "../components/games/ban-chu/game";

// With motion on: the shot flies and the heart warning fades.
jest.mock("../lib/use-reduce-motion", () => ({ useReduceMotion: () => false }));

const words = Array.from({ length: 60 }, (_, i) => ({ id: `w${i}`, word: `w${"abcdefghij"[Math.floor(i / 10)]}${"abcdefghij"[i % 10]}`, meaningVi: `nghĩa ${i}` }));
const wait = (ms: number) => act(async () => { jest.advanceTimersByTime(ms); });

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

it("warns about a lost heart and keeps the ván running", async () => {
  await render(<BanChuGame words={words} onEnd={() => undefined} onExit={() => undefined} />);
  await wait(BAN_CHU.effects.introMs);
  for (let s = 0; s < 120 && !screen.queryByText("Ối, mất 1 tim!"); s += 1) await wait(1000);
  expect(screen.getByText("Ối, mất 1 tim!")).toBeTruthy();
  await fireEvent.press(screen.getByLabelText("Tạm dừng"));
  expect(screen.getByText("Tiếp tục")).toBeTruthy();
});
