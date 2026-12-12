import { StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { GoogleButton } from "../components/game/google-button";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { Confetti } from "../components/practice/confetti";
import { CountdownBar, GameProgress } from "../components/practice/game-bars";
import { GameButton } from "../components/practice/game-button";
import { MOOD_LABEL, Mascot, type Mood } from "../components/practice/mascot";
import { XpFloat } from "../components/practice/feedback-sheet";

describe("game UI pieces", () => {
  it("labels the mascot for every mood", async () => {
    for (const mood of Object.keys(MOOD_LABEL) as Mood[]) {
      const view = await render(<Mascot mood={mood} />);
      expect(screen.getByLabelText(MOOD_LABEL[mood])).toBeTruthy();
      await view.unmount();
    }
  });

  it("GameButton presses", async () => {
    const onPress = jest.fn();
    await render(<GameButton label="Kiểm tra" onPress={onPress} />);
    await fireEvent.press(screen.getByLabelText("Kiểm tra"));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("GameButton does not fire when disabled", async () => {
    const onPress = jest.fn();
    await render(<GameButton label="Kiểm tra" disabled onPress={onPress} />);
    await fireEvent.press(screen.getByLabelText("Kiểm tra"));
    expect(onPress).not.toHaveBeenCalled();
  });

  it("the countdown bar is a timer with the seconds as its value, and warns only when critical", async () => {
    const view = await render(<CountdownBar seconds={12} fraction={0.6} reduceMotion />);
    expect(screen.getByRole("timer")).toBeTruthy();
    expect(screen.getByText("12")).toBeTruthy();
    expect(screen.queryByText("⚠ Sắp hết giờ!")).toBeNull();
    await view.rerender(<CountdownBar seconds={4} fraction={0.2} reduceMotion />);
    expect(screen.getByText("⚠ Sắp hết giờ!")).toBeTruthy();
  });

  it("the progress bar reports its value", async () => {
    await render(<GameProgress fraction={0.5} reduceMotion />);
    expect(screen.getByRole("progressbar").props.accessibilityValue).toMatchObject({ now: 50 });
  });

  it("shows no +10 XP label under reduced motion", async () => {
    await render(<XpFloat reduceMotion />);
    expect(screen.queryByText("+10 XP")).toBeNull();
  });

  it("renders the +10 XP label and the confetti when motion is allowed", async () => {
    jest.useFakeTimers();
    await render(<XpFloat reduceMotion={false} />);
    expect(screen.getByText("+10 XP")).toBeTruthy();
    await act(async () => { jest.advanceTimersByTime(1500); });
    const confetti = await render(<Confetti />);
    await act(async () => { jest.advanceTimersByTime(3000); });
    await confetti.unmount();
    jest.useRealTimers();
  });
});

describe("Mascot accessibility", () => {
  it("is hidden from screen readers when decorative, labelled otherwise", async () => {
    const view = await render(<Mascot mood="happy" decorative />);
    expect(screen.queryByLabelText(MOOD_LABEL.happy)).toBeNull();
    await view.unmount();
    await render(<Mascot mood="happy" />);
    expect(screen.getByLabelText(MOOD_LABEL.happy)).toBeTruthy();
  });
});

describe("GoogleButton disabled", () => {
  it("dims the coloured disc", async () => {
    await render(<GoogleButton label="Đăng nhập Google" disabled onPress={() => undefined} />);
    const btn = screen.getByLabelText("Đăng nhập Google");
    const disc = btn.children[0] as unknown as { props: { style: StyleProp<ViewStyle> } };
    expect(StyleSheet.flatten(disc.props.style)?.opacity).toBeLessThan(1);
  });
});
