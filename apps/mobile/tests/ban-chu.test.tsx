import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { BAN_CHU, type BanChuState } from "@ielts/shared";
import { AppState } from "react-native";
import { BanChuGame } from "../components/games/ban-chu/game";

const words = Array.from({ length: 60 }, (_, i) => ({ id: `w${i}`, word: `w${"abcdefghij"[Math.floor(i / 10)]}${"abcdefghij"[i % 10]}`, meaningVi: `nghĩa ${i}` }));
const wait = (ms: number) => act(async () => { jest.advanceTimersByTime(ms); });

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

const open = async () => {
  const onEnd = jest.fn<void, [BanChuState]>();
  const onExit = jest.fn();
  await render(<BanChuGame words={words} onEnd={onEnd} onExit={onExit} />);
  await wait(BAN_CHU.effects.introMs);
  return { onEnd, onExit };
};

it("shows three hearts and the full clock, and runs the clock after the board is in", async () => {
  await open();
  expect(screen.getByLabelText("Còn 3 tim")).toBeTruthy();
  expect(screen.getByText("2:00")).toBeTruthy();
  await wait(5000);
  expect(screen.getByText("1:55")).toBeTruthy();
});

it("stops the clock while paused", async () => {
  await open();
  await fireEvent.press(screen.getByLabelText("Tạm dừng"));
  await wait(10_000);
  await fireEvent.press(screen.getByText("Tiếp tục"));
  expect(screen.getByText("2:00")).toBeTruthy();
});

it("pauses when the app leaves the screen", async () => {
  const listen = jest.spyOn(AppState, "addEventListener");
  await open();
  await act(async () => { listen.mock.calls.forEach(([, onChange]) => onChange("background")); });
  expect(screen.getByText("Tiếp tục")).toBeTruthy();
});

it("asks before leaving a ván", async () => {
  const { onExit } = await open();
  await fireEvent.press(screen.getByLabelText("Thoát"));
  expect(screen.getByText("Thoát thì ván này không được tính XP.")).toBeTruthy();
  expect(onExit).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByText("Thoát"));
  expect(onExit).toHaveBeenCalledTimes(1);
});

it("hands the ván in once when the hearts run out", async () => {
  const { onEnd } = await open();
  await wait(BAN_CHU.time.defaultSec * 1000);
  expect(onEnd).toHaveBeenCalledTimes(1);
  expect(onEnd.mock.calls[0]![0].lives).toBe(0);
});
