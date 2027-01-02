import { act, cleanup, fireEvent, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo, Alert } from "react-native";
import type { Lesson } from "@ielts/shared";
import { PracticeShell } from "../components/practice/practice-shell";
import type { XpReceipt } from "../lib/xp-view";

const lesson = {
  id: "x", slug: "x", title: "Bài X", level: "A1", order: 1, version: 1, tracks: ["grammar"], sections: [],
  exercises: [
    {
      type: "choice", title: "Chọn", instruction: "Chọn đáp án đúng.",
      items: [{ prompt: "I ___ happy", options: ["am", "is"], answer: 0, explanation: "Dùng am với I" }],
    },
    {
      type: "fill", title: "Điền", instruction: "Điền từ.",
      items: [{ prompt: "She ___ fast", answers: ["runs"], explanation: "Thêm s" }],
    },
    {
      type: "tap", title: "Chạm", instruction: "Chạm từ sai.",
      items: [{ sentence: "She run fast", answerIndex: 1, explanation: "run -> runs" }],
    },
  ],
} as unknown as Lesson;

const mixed = {
  ...lesson,
  exercises: [
    { type: "choice", title: "Chọn", instruction: "Chọn.", items: [
      { prompt: "I ___ happy", options: ["am", "is"], answer: 0, explanation: "e" },
      { prompt: "You ___ nice", options: ["are", "is"], answer: 0, explanation: "e" },
    ] },
    { type: "translate", title: "Dịch", instruction: "Dịch.", items: [{ prompt: "Tôi vui", modelAnswer: "I am happy", acceptedAnswers: ["I am happy"] }] },
    { type: "open", title: "Viết", instruction: "Viết.", items: [{ prompt: "Nói về bạn", rubric: "Có chủ ngữ", sample: "I am Lan." }] },
  ],
} as unknown as Lesson;

const setup = async (l: Lesson = lesson, hasNext = false, xp: XpReceipt | null = null) => {
  const onOtherLevel = jest.fn();
  const onFinish = jest.fn();
  const onStart = jest.fn();
  const onNext = jest.fn();
  const onRoadmap = jest.fn();
  const onExit = jest.fn();
  await render(<PracticeShell exercises={l.exercises} difficulty="easy" xp={xp} onOtherLevel={onOtherLevel} hasNext={hasNext} onNext={onNext} onRoadmap={onRoadmap} onExit={onExit} onStart={onStart} onFinish={onFinish} />);
  return { onFinish, onStart, onNext, onRoadmap, onExit, onOtherLevel };
};

const begin = () => fireEvent.press(screen.getByLabelText("Bắt đầu"));
const check = () => fireEvent.press(screen.getByLabelText("Kiểm tra"));
const tick = async (ms: number) => {
  await act(async () => { jest.advanceTimersByTime(ms); });
};

/** Plays the 3-level lesson: `answers` are right, wrong, or right for the three levels. */
const play = async (answers: [boolean, boolean, boolean]) => {
  await begin();
  await fireEvent.press(screen.getByLabelText(answers[0] ? "am" : "is"));
  await check();
  await fireEvent.press(screen.getByLabelText("Xong cấp này"));
  await fireEvent.press(screen.getByLabelText("Sang cấp tiếp"));
  await begin();
  await fireEvent.changeText(screen.getByLabelText("Gõ đáp án của bạn"), answers[1] ? "runs" : "run");
  await check();
  await fireEvent.press(screen.getByLabelText("Xong cấp này"));
  await fireEvent.press(screen.getByLabelText("Sang cấp tiếp"));
  await begin();
  await fireEvent.press(screen.getByLabelText(answers[2] ? "run" : "She"));
  await check();
  await fireEvent.press(screen.getByLabelText("Xong cấp này"));
  await fireEvent.press(screen.getByLabelText("Xem kết quả"));
};

describe("PracticeShell", () => {
  afterEach(async () => {
    // Unmount first, so no interval outlives the fake clock of its own test.
    await cleanup();
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it("shows the level intro first, with the time limit and the pass mark", async () => {
    const { onStart } = await setup();
    expect(onStart).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Cấp 1/3")).toBeTruthy();
    expect(screen.getByText("1 câu")).toBeTruthy();
    expect(screen.getByText("tối đa 20 giây mỗi câu")).toBeTruthy();
    expect(screen.getByText("Đạt khi đúng hết")).toBeTruthy();
    await begin();
    expect(screen.getByText("Cấp 1/3 · Câu 1/1")).toBeTruthy();
    expect(screen.getByLabelText("Thoát, chọn lại mức")).toBeTruthy();
  });

  it("keeps 'Kiểm tra' disabled until the learner answers", async () => {
    await setup();
    await begin();
    expect(screen.getByLabelText("Kiểm tra").props.accessibilityState.disabled).toBe(true);
    await fireEvent.press(screen.getByLabelText("am"));
    expect(screen.getByLabelText("Kiểm tra").props.accessibilityState.disabled).toBe(false);
  });

  it("the close button leaves to the lesson", async () => {
    const { onExit } = await setup();
    await begin();
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    await fireEvent.press(screen.getByLabelText("Thoát, chọn lại mức"));
    await act(async () => { alert.mock.calls[0]?.[2]?.find((b) => b.style === "destructive")?.onPress?.(); });
    expect(onExit).toHaveBeenCalledTimes(1);
    alert.mockRestore();
  });

  it("a failed full run: 'Chưa đạt', primary 'Làm lại mức này', review-only retry, other level, no next lesson", async () => {
    const { onFinish, onRoadmap, onNext } = await setup(lesson, true);
    await play([true, false, true]);
    expect(screen.getByText("Gần được rồi!")).toBeTruthy();
    expect(screen.getByText("✗ Mức Dễ: Chưa đạt (cần đúng hết)")).toBeTruthy();
    expect(screen.getByText("67%")).toBeTruthy();
    expect(screen.getByText("2/3")).toBeTruthy();
    expect(screen.queryByText(/XP/)).toBeNull(); // a failed run shows no XP line
    expect(screen.getByText("Câu sai (1)")).toBeTruthy();
    expect(screen.getByLabelText("Làm lại mức này")).toBeTruthy();
    expect(screen.getByLabelText("Làm lại câu sai")).toBeTruthy();
    expect(screen.getByLabelText("Chọn mức khác")).toBeTruthy();
    expect(screen.getByText("Làm lại câu sai chỉ để ôn, không tính điểm.")).toBeTruthy();
    expect(screen.queryByLabelText("Bài tiếp theo")).toBeNull();
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish.mock.calls[0][0]).toMatchObject({ mode: "full", firstRun: null });
    expect(onFinish.mock.calls[0][0].results).toHaveLength(3);
    expect(screen.queryByLabelText("Về lộ trình")).toBeNull(); // only after a pass
    expect(onRoadmap).not.toHaveBeenCalled();
    expect(onNext).not.toHaveBeenCalled();
  });

  it("a passed run: 'Đạt' and the next lesson is the primary button", async () => {
    const { onNext } = await setup(lesson, true);
    await play([true, true, true]);
    expect(screen.getByText("Xong mức Dễ!")).toBeTruthy();
    expect(screen.getByText("✓ Mức Dễ: Đạt")).toBeTruthy();
    expect(screen.getByText("100%")).toBeTruthy();
    expect(screen.queryByLabelText("Làm lại câu sai")).toBeNull();
    expect(screen.queryByLabelText("Làm lại mức này")).toBeNull();
    expect(screen.getByLabelText("Chọn mức khác")).toBeTruthy();
    await fireEvent.press(screen.getByLabelText("Bài tiếp theo"));
    expect(onNext).toHaveBeenCalled();
  });

  it("a passed run without a next lesson ends with 'Về lộ trình'", async () => {
    const { onRoadmap, onOtherLevel } = await setup(lesson, false);
    await play([true, true, true]);
    expect(screen.queryByLabelText("Bài tiếp theo")).toBeNull();
    await fireEvent.press(screen.getByLabelText("Chọn mức khác"));
    expect(onOtherLevel).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByLabelText("Về lộ trình"));
    expect(onRoadmap).toHaveBeenCalledTimes(1);
  });

  describe("XP line on the result", () => {
    it("first pass shows the real +X XP, read as points", async () => {
      await setup(lesson, false, { kind: "got", xpAwarded: 20, firstPass: true });
      await play([true, true, true]);
      expect(screen.getByText("+20 XP")).toBeTruthy();
      expect(screen.getByLabelText("Nhận thêm 20 điểm XP")).toBeTruthy();
      expect(screen.queryByText("+10 XP")).toBeNull();
    });

    it("shows 'Đang tính XP...' while saving, and a note when the number comes later", async () => {
      await setup(lesson, false, null);
      await play([true, true, true]);
      expect(screen.getByText("Đang tính XP...")).toBeTruthy();
    });

    it("passing a level again says the XP was already received; a failed run has no XP line", async () => {
      await setup(lesson, false, { kind: "got", xpAwarded: 0, firstPass: false });
      await play([true, true, true]);
      expect(screen.getByText("Bạn đã nhận XP của mức này rồi")).toBeTruthy();
    });

    it("signed in but not synced: the XP follows later", async () => {
      await setup(lesson, false, { kind: "later" });
      await play([true, true, true]);
      expect(screen.getByText("XP sẽ cập nhật khi đồng bộ")).toBeTruthy();
    });

    it("a failed run never shows XP even when a receipt exists", async () => {
      await setup(lesson, false, { kind: "got", xpAwarded: 20, firstPass: true });
      await play([true, false, true]);
      expect(screen.queryByText(/XP/)).toBeNull();
    });
  });

  it("shows the verdict sheet with the right answer after a wrong answer", async () => {
    await setup();
    await begin();
    await fireEvent.press(screen.getByLabelText("is"));
    await check();
    expect(screen.getByText("Chưa đúng")).toBeTruthy();
    expect(screen.getAllByText("am").length).toBeGreaterThan(1);
    expect(screen.getByText("Dùng am với I")).toBeTruthy();
  });

  it("retries only the wrong items and keeps the first score", async () => {
    const { onFinish } = await setup(lesson, true);
    await play([false, false, true]);
    await fireEvent.press(screen.getByLabelText("Làm lại câu sai"));
    expect(screen.getByText("Làm lại câu sai · Câu 1/2")).toBeTruthy();
    await fireEvent.press(screen.getByLabelText("am"));
    await check();
    await fireEvent.press(screen.getByLabelText("Câu tiếp"));
    await fireEvent.changeText(screen.getByLabelText("Gõ đáp án của bạn"), "runs");
    await check();
    await fireEvent.press(screen.getByLabelText("Xem kết quả"));
    expect(screen.getByText("Kết quả làm lại câu sai")).toBeTruthy();
    expect(onFinish).toHaveBeenCalledTimes(2);
    expect(onFinish.mock.calls[1][0].mode).toBe("retry");
    expect(onFinish.mock.calls[1][0].firstRun).toHaveLength(3);
    // The first run failed, so redoing the whole level stays the main way forward.
    expect(screen.getByLabelText("Làm lại mức này")).toBeTruthy();
    expect(screen.queryByLabelText("Bài tiếp theo")).toBeNull();
  });

  describe("countdown", () => {
    beforeEach(() => { jest.useFakeTimers(); });

    it("counts a question out as wrong ('Hết giờ rồi!') and keeps what was typed", async () => {
      const { onFinish } = await setup();
      await begin();
      await fireEvent.press(screen.getByLabelText("am"));
      await check();
      await fireEvent.press(screen.getByLabelText("Xong cấp này"));
      await fireEvent.press(screen.getByLabelText("Sang cấp tiếp"));
      await begin();
      await fireEvent.changeText(screen.getByLabelText("Gõ đáp án của bạn"), "runs");
      await tick(29000);
      expect(screen.queryByText("Hết giờ rồi!")).toBeNull();
      await tick(1500);
      expect(screen.getByText("Hết giờ rồi!")).toBeTruthy();
      expect(screen.getByText("Bạn đang gõ (không được chấm): runs")).toBeTruthy();
      expect(screen.getByText("runs", { exact: true })).toBeTruthy();
      await fireEvent.press(screen.getByLabelText("Xong cấp này"));
      await fireEvent.press(screen.getByLabelText("Sang cấp tiếp"));
      await begin();
      await fireEvent.press(screen.getByLabelText("run"));
      await check();
      await fireEvent.press(screen.getByLabelText("Xong cấp này"));
      await fireEvent.press(screen.getByLabelText("Xem kết quả"));
      expect(screen.getByText("Hết giờ: 1 câu")).toBeTruthy();
      expect(screen.getByText("Hết giờ")).toBeTruthy();
      expect(onFinish.mock.calls[0][0].results[1]).toMatchObject({ correct: false, timedOut: true });
    });

    it("restarts the clock for each question and stops it once checked", async () => {
      await setup(mixed);
      await begin();
      await tick(15000);
      await fireEvent.press(screen.getByLabelText("am"));
      await check();
      await tick(60000);
      await fireEvent.press(screen.getByLabelText("Câu tiếp"));
      await tick(15000);
      expect(screen.queryByText("Hết giờ rồi!")).toBeNull();
      await tick(6000);
      expect(screen.getByText("Hết giờ rồi!")).toBeTruthy();
    });

    it("shows urgency: the warning label appears at 5 seconds and the timer role is exposed", async () => {
      await setup();
      await begin();
      expect(screen.getByRole("timer")).toBeTruthy();
      expect(screen.queryByText("⚠ Sắp hết giờ!")).toBeNull();
      await tick(14500);
      expect(screen.queryByText("⚠ Sắp hết giờ!")).toBeNull();
      await tick(1000);
      expect(screen.getByText("⚠ Sắp hết giờ!")).toBeTruthy();
    });

    it("announces only at 10 and 5 seconds", async () => {
      const announce = jest.spyOn(AccessibilityInfo, "announceForAccessibility").mockImplementation(() => undefined);
      announce.mockClear(); // RN's jest setup already mocks it, so calls from earlier tests would still be counted
      await setup();
      await begin();
      await tick(9000);
      expect(announce).not.toHaveBeenCalled();
      await tick(1200);
      expect(announce).toHaveBeenCalledWith("Còn 10 giây");
      await tick(5000);
      expect(announce).toHaveBeenCalledWith("Còn 5 giây");
      await tick(3000);
      expect(announce).toHaveBeenCalledTimes(2);
    });

    it("offers no self-marking after a translate timeout, and open items have no timer", async () => {
      await setup(mixed);
      await begin();
      await fireEvent.press(screen.getByLabelText("am"));
      await check();
      await fireEvent.press(screen.getByLabelText("Câu tiếp"));
      await fireEvent.press(screen.getByLabelText("are"));
      await check();
      await fireEvent.press(screen.getByLabelText("Xong cấp này"));
      await fireEvent.press(screen.getByLabelText("Sang cấp tiếp"));
      await begin();
      await tick(91000);
      expect(screen.getByText("Hết giờ rồi!")).toBeTruthy();
      expect(screen.queryByLabelText("Đúng ý")).toBeNull();
      expect(screen.queryByLabelText("Chưa đúng ý")).toBeNull();
      expect(screen.getByLabelText("Xong cấp này").props.accessibilityState.disabled).toBe(false);
      await fireEvent.press(screen.getByLabelText("Xong cấp này"));
      await fireEvent.press(screen.getByLabelText("Sang cấp tiếp"));
      await begin();
      expect(screen.queryByRole("timer")).toBeNull();
      await tick(200000);
      expect(screen.queryByText("Hết giờ rồi!")).toBeNull();
    });

    it("clears the interval on unmount", async () => {
      const set = jest.spyOn(globalThis, "setInterval");
      const clear = jest.spyOn(globalThis, "clearInterval");
      const { unmount } = await render(
        <PracticeShell exercises={lesson.exercises} difficulty="easy" xp={null} onOtherLevel={jest.fn()} hasNext={false} onNext={jest.fn()} onRoadmap={jest.fn()} />,
      );
      await begin();
      const ids = set.mock.results.map((r) => r.value);
      expect(ids.length).toBeGreaterThan(0);
      await unmount();
      for (const id of ids) expect(clear).toHaveBeenCalledWith(id);
    });
  });
});

describe("PracticeShell timeout race", () => {
  afterEach(async () => {
    await cleanup();
    jest.useRealTimers();
  });

  it("keeps the checked result when Kiểm tra and the timeout land in the same moment", async () => {
    jest.useFakeTimers();
    await setup();
    await fireEvent.press(screen.getByLabelText("Bắt đầu"));
    await fireEvent.press(screen.getByLabelText("am"));
    await act(async () => {
      fireEvent.press(screen.getByLabelText("Kiểm tra"));
      jest.advanceTimersByTime(60000);
    });
    expect(screen.queryByText("Hết giờ rồi!")).toBeNull();
    expect(screen.getByText("Xong cấp này")).toBeTruthy();
  });
});
