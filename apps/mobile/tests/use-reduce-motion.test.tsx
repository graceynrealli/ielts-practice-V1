import { act, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo, Text } from "react-native";

// jest.setup.ts replaces the hook with "reduced" for every test; here the real one is under test.
const { useReduceMotion } = jest.requireActual("../lib/use-reduce-motion") as typeof import("../lib/use-reduce-motion");

function Probe() {
  return <Text>{useReduceMotion() ? "reduced" : "full"}</Text>;
}

describe("useReduceMotion", () => {
  afterEach(() => jest.restoreAllMocks());

  it("follows the system setting and its changes", async () => {
    jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(true);
    let listener: (on: boolean) => void = () => undefined;
    const remove = jest.fn();
    jest.spyOn(AccessibilityInfo, "addEventListener").mockImplementation((_name, handler) => {
      listener = handler as (on: boolean) => void;
      return { remove } as unknown as ReturnType<typeof AccessibilityInfo.addEventListener>;
    });
    const { unmount } = await render(<Probe />);
    expect(await screen.findByText("reduced")).toBeTruthy();
    await act(async () => { listener(false); });
    expect(screen.getByText("full")).toBeTruthy();
    await unmount();
    expect(remove).toHaveBeenCalled();
  });
});
