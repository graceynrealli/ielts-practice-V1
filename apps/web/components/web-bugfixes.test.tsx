// @vitest-environment jsdom
import { GAME_START_TEXT, check, initialState, startRetry, advance, nextLevel, type Exercise } from "@ielts/shared";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { openPassIds } from "../lib/open-pass";
import { speak } from "../lib/speak";
import { SETTINGS_KEY } from "../lib/settings";
import { MemoryGame } from "./games/memory-game";
import { usePlayback } from "./ipa/use-playback";
import { isDockPath } from "./main-nav";
import { HistoryList } from "./me/history-list";
import { ItemInput } from "./practice/item-input";
import { ResultView } from "./practice/result-view";

vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ refresh: vi.fn() }) }));

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("memory game", () => {
  const word = (i: number) => ({ id: `w${i}`, word: `word${i}`, meaningVi: `nghĩa ${i}` });
  const cards = [0, 1].flatMap((i) => [
    { cardId: `a${i}`, wordId: word(i).id, text: word(i).word, side: "word" as const },
    { cardId: `b${i}`, wordId: word(i).id, text: word(i).meaningVi, side: "meaning" as const },
  ]);
  const round = { roundId: "r", game: "memory", style: "table", boards: [cards] } as never;

  it("reports when play really begins, and ignores flips while paused", () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "performance"] });
    const begin = vi.fn();
    render(<MemoryGame round={round} finish={vi.fn()} begin={begin} />);
    expect(begin).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: GAME_START_TEXT.solo }));
    expect(begin).toHaveBeenCalledTimes(1);
    act(() => { vi.advanceTimersByTime(30_000 / 2); });
    fireEvent.click(screen.getByRole("button", { name: "Tạm dừng" }));
    fireEvent.click(screen.getByRole("button", { name: "Thẻ úp số 1" }));
    expect(screen.getByRole("button", { name: "Thẻ úp số 1" })).toBeTruthy();
  });
});

describe("typed answers submit with Enter", () => {
  const fill = { type: "fill", title: "t", instruction: "i", items: [{ prompt: "p", answers: ["a"] }] } as unknown as Exercise;
  const translate = { type: "translate", title: "t", instruction: "i", items: [{ prompt: "p", answers: ["a"] }] } as unknown as Exercise;

  it("submits a fill answer", () => {
    const onSubmit = vi.fn();
    render(<ItemInput exercise={fill} itemIndex={0} locked={false} onChange={vi.fn()} onSubmit={onSubmit} />);
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "Enter" });
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("keeps Shift+Enter as a new line and ignores an unfinished keyboard composition", () => {
    const onSubmit = vi.fn();
    render(<ItemInput exercise={translate} itemIndex={0} locked={false} onChange={vi.fn()} onSubmit={onSubmit} />);
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "Enter", shiftKey: true });
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "Enter", isComposing: true });
    expect(onSubmit).not.toHaveBeenCalled();
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "Enter" });
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });
});

describe("a failed retry of wrong answers", () => {
  it("does not say the lesson is complete", () => {
    const exercises = [{ type: "choice", title: "t", instruction: "i", items: [{ prompt: "p", options: ["a", "b"], answer: 0 }] }] as unknown as Exercise[];
    const wrong = { type: "choice", index: 1 } as const;
    const first = nextLevel(advance(check(initialState(exercises), exercises, wrong), exercises), exercises);
    const done = advance(check(startRetry(first), exercises, wrong), exercises);
    render(<ResultView lessonSlug="x" exercises={exercises} state={done} firstRun={first} nextSlug={null} onRetryWrong={vi.fn()} onRestart={vi.fn()} />);
    expect(screen.queryByText("Bài hoàn thành!")).toBeNull();
    expect(screen.getByText("Gần được rồi!")).toBeTruthy();
  });
});

describe("history of an open-question-only level", () => {
  const attempt = { id: "a1", lessonId: "l1", score: 0, createdAt: "2027-01-01T00:00:00Z", difficulty: "hard" as const, xpAwarded: 0 };
  const progress = (bestScore: number, status: "passed" | "attempted") => [
    { lessonId: "l1", status: "completed" as const, score: null, updatedAt: "", levels: [{ difficulty: "hard" as const, status, bestScore }] },
  ];

  it("spots the pass: passed with no score at all", () => {
    expect([...openPassIds([attempt], progress(0, "passed"))]).toEqual(["a1"]);
    expect([...openPassIds([attempt], progress(0, "attempted"))]).toEqual([]);
    expect([...openPassIds([attempt], progress(100, "passed"))]).toEqual([]);
  });

  it("shows Đạt without a percentage", () => {
    const item = { id: "a1", title: "Bài", href: null, score: 0, when: "hôm nay", difficulty: "hard" as const, xpAwarded: 0 };
    render(<HistoryList items={[item]} startHref={null} openPasses={new Set(["a1"])} />);
    expect(screen.getByText("Đạt")).toBeTruthy();
    expect(screen.queryByText("0%")).toBeNull();
  });
});

describe("pronunciation volume", () => {
  const heard = (soundEnabled: boolean, volume: number) => {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({ soundEnabled, volume }));
    const players: { volume: number }[] = [];
    vi.stubGlobal("Audio", class { volume = 1; playbackRate = 1; constructor() { players.push(this); } play = () => Promise.resolve(); pause = () => undefined; });
    let say: ReturnType<typeof usePlayback>["say"] | undefined;
    const Probe = () => { say = usePlayback(1, 0).say; return null; };
    render(<Probe />);
    act(() => say?.("/a.mp3", () => undefined));
    return players[0]?.volume;
  };

  it.each([[true, 0, 0], [false, 20, 0.2], [true, 60, 0.6]])("sound on=%s at %i%% plays at %f", (on, volume, want) => {
    expect(heard(on, volume)).toBe(want);
  });

  it("uses the same level for the browser voice", () => {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({ soundEnabled: false, volume: 20 }));
    const spoken: { volume: number }[] = [];
    vi.stubGlobal("SpeechSynthesisUtterance", class { volume = 1; });
    vi.stubGlobal("speechSynthesis", { cancel: vi.fn(), speak: (u: { volume: number }) => spoken.push(u) });
    speak("cat", true);
    expect(spoken[0]?.volume).toBe(0.2);
  });
});

describe("phone menu", () => {
  it.each(["/settings", "/phat-am"])("is shown on %s", (path) => expect(isDockPath(path)).toBe(true));
});
