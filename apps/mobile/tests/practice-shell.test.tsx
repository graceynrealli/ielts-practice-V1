import { fireEvent, render, screen } from "@testing-library/react-native";
import type { Lesson } from "@ielts/shared";
import { PracticeShell } from "../components/practice/practice-shell";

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

const setup = async (hasNext = false) => {
  const onFinish = jest.fn();
  const onStart = jest.fn();
  const onNext = jest.fn();
  const onRoadmap = jest.fn();
  await render(<PracticeShell lesson={lesson} hasNext={hasNext} onNext={onNext} onRoadmap={onRoadmap} onStart={onStart} onFinish={onFinish} />);
  return { onFinish, onStart, onNext, onRoadmap };
};

describe("PracticeShell", () => {
  it("keeps 'Kiểm tra' disabled until the learner answers", async () => {
    await setup();
    expect(screen.getByLabelText("Kiểm tra").props.accessibilityState.disabled).toBe(true);
    await fireEvent.press(screen.getByLabelText("am"));
    expect(screen.getByLabelText("Kiểm tra").props.accessibilityState.disabled).toBe(false);
  });

  it("plays three types, reports the run and shows wrong answers with the right one", async () => {
    const { onFinish, onStart, onRoadmap } = await setup();
    expect(onStart).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByLabelText("am"));
    await fireEvent.press(screen.getByLabelText("Kiểm tra"));
    expect(screen.getAllByText("✓ Đúng rồi!").length).toBeGreaterThan(0);
    await fireEvent.press(screen.getByLabelText("Xong cấp này"));
    expect(screen.getByText("Bạn đúng 1/1 câu")).toBeTruthy();
    await fireEvent.press(screen.getByLabelText("Sang cấp tiếp"));

    await fireEvent.changeText(screen.getByLabelText("Gõ đáp án của bạn"), "run");
    await fireEvent.press(screen.getByLabelText("Kiểm tra"));
    expect(screen.getAllByText("✗ Chưa đúng").length).toBeGreaterThan(0);
    expect(screen.getByText("runs")).toBeTruthy();
    await fireEvent.press(screen.getByLabelText("Xong cấp này"));
    await fireEvent.press(screen.getByLabelText("Sang cấp tiếp"));

    await fireEvent.press(screen.getByLabelText("run"));
    await fireEvent.press(screen.getByLabelText("Kiểm tra"));
    await fireEvent.press(screen.getByLabelText("Xong cấp này"));
    await fireEvent.press(screen.getByLabelText("Xem kết quả"));

    expect(screen.getByText("Hoàn thành bài tập")).toBeTruthy();
    expect(screen.getByText("Điểm: 67%")).toBeTruthy();
    expect(screen.getByText("Câu sai (1)")).toBeTruthy();
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish.mock.calls[0][0]).toMatchObject({ mode: "full", firstRun: null });
    expect(onFinish.mock.calls[0][0].results).toHaveLength(3);

    await fireEvent.press(screen.getByLabelText("Về lộ trình"));
    expect(onRoadmap).toHaveBeenCalled();
  });

  it("retries only the wrong items and keeps the first score", async () => {
    const { onFinish } = await setup(true);
    await fireEvent.press(screen.getByLabelText("is"));
    await fireEvent.press(screen.getByLabelText("Kiểm tra"));
    await fireEvent.press(screen.getByLabelText("Xong cấp này"));
    await fireEvent.press(screen.getByLabelText("Sang cấp tiếp"));
    await fireEvent.changeText(screen.getByLabelText("Gõ đáp án của bạn"), "wrong");
    await fireEvent.press(screen.getByLabelText("Kiểm tra"));
    await fireEvent.press(screen.getByLabelText("Xong cấp này"));
    await fireEvent.press(screen.getByLabelText("Sang cấp tiếp"));
    await fireEvent.press(screen.getByLabelText("run"));
    await fireEvent.press(screen.getByLabelText("Kiểm tra"));
    await fireEvent.press(screen.getByLabelText("Xong cấp này"));
    await fireEvent.press(screen.getByLabelText("Xem kết quả"));
    expect(screen.getByLabelText("Bài tiếp theo")).toBeTruthy();

    await fireEvent.press(screen.getByLabelText("Làm lại câu sai"));
    expect(screen.getByText("Làm lại câu sai · Câu 1/2")).toBeTruthy();
    await fireEvent.press(screen.getByLabelText("am"));
    await fireEvent.press(screen.getByLabelText("Kiểm tra"));
    await fireEvent.press(screen.getByLabelText("Câu tiếp"));
    await fireEvent.changeText(screen.getByLabelText("Gõ đáp án của bạn"), "runs");
    await fireEvent.press(screen.getByLabelText("Kiểm tra"));
    await fireEvent.press(screen.getByLabelText("Xem kết quả"));
    expect(screen.getByText("Kết quả làm lại câu sai")).toBeTruthy();
    expect(onFinish).toHaveBeenCalledTimes(2);
    expect(onFinish.mock.calls[1][0].mode).toBe("retry");
    expect(onFinish.mock.calls[1][0].firstRun).toHaveLength(3);
  });
});
