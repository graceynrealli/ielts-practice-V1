import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { IPA_SOUNDS, soundAudioId, wordAudioId } from "@ielts/shared";
import { createAudioPlayer } from "expo-audio";

import PronunciationScreen from "../app/phat-am";
import { PronunciationEntry } from "../components/ipa/entry-card";
import { IPA_AUDIO } from "../lib/ipa-audio";

const mockPush = jest.fn();
jest.mock("expo-router", () => ({ useRouter: () => ({ push: mockPush, back: jest.fn(), canGoBack: () => true, replace: jest.fn() }) }));
jest.mock("expo-audio", () => ({
  createAudioPlayer: jest.fn(() => ({ duration: 0.5, volume: 1, play: jest.fn(), pause: jest.fn(), remove: jest.fn(), setPlaybackRate: jest.fn() })),
  setAudioModeAsync: jest.fn(() => Promise.resolve()),
}));

const create = createAudioPlayer as jest.Mock;
const lastPlayer = () => create.mock.results[create.mock.results.length - 1]!.value;
const lastSource = () => create.mock.calls[create.mock.calls.length - 1]![0];

describe("IPA screen", () => {
  beforeEach(() => create.mockClear());

  it("bundles a file for every sound and example word", () => {
    const ids = IPA_SOUNDS.flatMap((s) => [soundAudioId(s.id), ...s.examples.map(wordAudioId)]);
    expect(ids.filter((id) => IPA_AUDIO[id] === undefined)).toEqual([]);
  });

  it("shows all 41 sounds and plays nothing until asked", async () => {
    await render(<PronunciationScreen />);
    expect(screen.getAllByLabelText(/^Âm /)).toHaveLength(41);
    expect(create).not.toHaveBeenCalled();
  });

  it("shows and plays the chosen sound", async () => {
    await render(<PronunciationScreen />);
    const s = IPA_SOUNDS.find((x) => x.id === "s")!;
    await fireEvent.press(screen.getByLabelText(`Âm ${s.symbol}, ví dụ ${s.examples[0]}`));
    expect(screen.getByText(s.tip)).toBeTruthy();
    expect(lastSource()).toBe(IPA_AUDIO[soundAudioId("s")]);
    expect(lastPlayer().play).toHaveBeenCalled();
  });

  it("plays example words at the chosen speed and frees the earlier player", async () => {
    await render(<PronunciationScreen />);
    await fireEvent.press(screen.getByLabelText("Tốc độ 0.5x"));
    const [first] = IPA_SOUNDS[0]!.examples;
    await fireEvent.press(screen.getByLabelText(`Nghe từ ${first}`));
    const word = lastPlayer();
    expect(lastSource()).toBe(IPA_AUDIO[wordAudioId(first)]);
    expect(word.setPlaybackRate).toHaveBeenCalledWith(0.5);
    await act(async () => void fireEvent.press(screen.getByLabelText("Nghe và xem")));
    expect(word.remove).toHaveBeenCalled();
  });

  it("opens from the roadmap card", async () => {
    await render(<PronunciationEntry />);
    await fireEvent.press(screen.getByLabelText("Phát âm, bảng IPA"));
    expect(mockPush).toHaveBeenCalledWith("/phat-am");
  });
});
