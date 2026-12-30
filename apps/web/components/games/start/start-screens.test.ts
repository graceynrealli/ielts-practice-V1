// @vitest-environment jsdom
import { BAN_CHU } from "@ielts/shared";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { StartScreen as BanChuStart } from "../ban-chu/screens";
import { WordSearchChooser } from "../wordsearch-screens";

/** The screens before a ván: playing alone is the plain first choice on every game. */

vi.mock("../duel/entry", () => ({ DuelEntry: () => null }));

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

const chooser = () => {
  const onStart = vi.fn();
  render(createElement(WordSearchChooser, {
    level: "easy", topics: [{ key: "food", count: 12 }, { key: "home", count: 2 }],
    notice: null, onLevel: () => undefined, onStart,
  }));
  return onStart;
};

describe("Tìm từ", () => {
  it("starts a mixed ván from the solo button", () => {
    const onStart = chooser();
    fireEvent.click(screen.getByRole("button", { name: /Oánh solo/ }));
    expect(onStart).toHaveBeenCalledWith(null);
  });
  it("starts a ván of the tapped topic at once", () => {
    const onStart = chooser();
    fireEvent.click(screen.getByRole("button", { name: /Đồ ăn/ }));
    expect(onStart).toHaveBeenCalledWith("food");
  });
  it("leaves out a topic with too few words", () => {
    chooser();
    expect(screen.queryByRole("button", { name: /Nhà/ })).toBeNull();
  });
  it("says what playing earns", () => {
    chooser();
    expect(screen.getByText("⭐ Chơi để nhận XP và sao")).toBeTruthy();
  });
});

describe("Bắn chữ", () => {
  const start = () => render(createElement(BanChuStart, { busy: false, onStart: () => undefined }));

  it("shows this device's record", () => {
    window.localStorage.setItem(BAN_CHU.recordKey, "120");
    start();
    expect(screen.getByText(/Kỷ lục: 120/)).toBeTruthy();
  });
  it("shows no record before the first ván", () => {
    start();
    expect(screen.queryByText(/Kỷ lục/)).toBeNull();
    expect(screen.getByRole("button", { name: /Oánh solo/ })).toBeTruthy();
  });
});
