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
  await render(<BanChuGame words={words} onEnd={onEnd} />);
  await wait(BAN_CHU.effects.introMs);
  return { onEnd };
};

it("shows three hearts and no clock", async () => {
  await open();
  expect(screen.getByLabelText("Còn 3 tim")).toBeTruthy();
  expect(screen.queryByText("2:00")).toBeNull();
});

it("pauses when the app leaves the screen", async () => {
  const listen = jest.spyOn(AppState, "addEventListener");
  await open();
  await act(async () => { listen.mock.calls.forEach(([, onChange]) => onChange("background")); });
  expect(screen.getByText("Tiếp tục")).toBeTruthy();
});

it("ends the ván and hands it in when the player leaves", async () => {
  const { onEnd } = await open();
  await fireEvent.press(screen.getByLabelText("Thoát"));
  expect(screen.getByText("Kết thúc ván này? Bạn vẫn được tính XP.")).toBeTruthy();
  expect(onEnd).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByText("Kết thúc"));
  expect(onEnd).toHaveBeenCalledTimes(1);
  expect(onEnd.mock.calls[0]![0].lives).toBe(3);
});

it("hands the ván in once when the hearts run out", async () => {
  const { onEnd } = await open();
  await wait(120_000);
  expect(onEnd).toHaveBeenCalledTimes(1);
  expect(onEnd.mock.calls[0]![0].lives).toBe(0);
});
