import { render } from "@testing-library/react-native";
import RootLayout from "../app/_layout";
import { game } from "../components/theme";

let mockOptions: { contentStyle?: { backgroundColor?: string } } | undefined;
jest.mock("expo-router", () => ({
  Stack: ({ screenOptions }: { screenOptions: typeof mockOptions }) => {
    mockOptions = screenOptions;
    return null;
  },
}));
jest.mock("expo-status-bar", () => ({ StatusBar: () => null }));
jest.mock("../lib/fonts", () => ({ useAppFonts: () => ({ ready: true, useCustom: false }) }));
jest.mock("../lib/session", () => ({ SessionProvider: ({ children }: { children: unknown }) => children }));

describe("root layout", () => {
  it("paints the area behind every screen, the floating menu included, in the app background", async () => {
    await render(<RootLayout />);
    expect(mockOptions?.contentStyle?.backgroundColor).toBe(game.bg);
  });
});
