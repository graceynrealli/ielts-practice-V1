import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { MEMORY_STYLES, buildMemoryBoards, createRng, type GameWord } from "@ielts/shared";
import { AppState } from "react-native";
import { MemoryGame } from "../components/games/memory-game";

const words: GameWord[] = ["house", "water", "money", "apple"].map((word, i) => ({ id: `w${i}`, word, meaningVi: `nghĩa ${word}`, level: "A1" }));
const boards = buildMemoryBoards(words, createRng(1));
const wait = (ms: number) => act(async () => { jest.advanceTimersByTime(ms); });

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

it("peeks, hides the cards, scores pairs and finishes when the last board is cleared", async () => {
  const onFinish = jest.fn();
  await render(<MemoryGame boards={boards} onFinish={onFinish} onExit={() => undefined} />);
  await fireEvent.press(screen.getByLabelText("▶ Oánh solo"));
  expect(screen.getByText("Nhớ vị trí nhé!")).toBeTruthy();
  await wait(3200);
  expect(screen.getAllByLabelText(/Thẻ úp số/)).toHaveLength(8);
  const position = (text: string) => boards[0]!.findIndex((c) => c.text === text) + 1;
  for (const w of words) {
    await fireEvent.press(screen.getByLabelText(`Thẻ úp số ${position(w.word)}`));
    await fireEvent.press(screen.getByLabelText(`Thẻ úp số ${position(w.meaningVi)}`));
  }
  expect(screen.getByLabelText("Điểm 120")).toBeTruthy();
  await wait(1000);
  expect(onFinish).toHaveBeenCalledTimes(1);
  expect(onFinish.mock.calls[0][0].matched).toHaveLength(4);
});

it("does not start a ván paused when the app left the screen on the intro", async () => {
  const listen = jest.spyOn(AppState, "addEventListener");
  await render(<MemoryGame boards={boards} onFinish={() => undefined} onExit={() => undefined} />);
  await act(async () => { listen.mock.calls.forEach(([, onChange]) => onChange("background")); });
  await fireEvent.press(screen.getByLabelText("▶ Oánh solo"));
  expect(screen.queryByText("Tạm dừng")).toBeNull();
});

it.each(MEMORY_STYLES)("deals the %s board with every card face down after the peek", async (look) => {
  await render(<MemoryGame boards={boards} look={look} onFinish={() => undefined} onExit={() => undefined} />);
  await fireEvent.press(screen.getByLabelText("▶ Oánh solo"));
  await wait(3200);
  expect(screen.getAllByLabelText(/Thẻ úp số/)).toHaveLength(8);
});
