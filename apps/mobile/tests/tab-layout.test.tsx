import { render, screen } from "@testing-library/react-native";
import type { ReactNode } from "react";
import TabsLayout from "../app/(tabs)/_layout";

type Options = { title: string; headerShown?: boolean };
const mockScreens: { name: string; options: Options }[] = [];
let mockLabel: ((props: { color: string; children: string }) => ReactNode) | undefined;

jest.mock("expo-router", () => {
  const Tabs = ({ children, screenOptions }: { children: ReactNode; screenOptions: { tabBarLabel?: typeof mockLabel } }) => {
    mockLabel = screenOptions.tabBarLabel;
    return children;
  };
  Tabs.Screen = (props: { name: string; options: Options }) => {
    mockScreens.push(props);
    return null;
  };
  return { Tabs, ThemeProvider: ({ children }: { children: ReactNode }) => children, DefaultTheme: { colors: {} } };
});
jest.mock("react-native-safe-area-context", () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
jest.mock("../components/app-header", () => ({ HeaderBrand: () => null, HeaderStats: () => null }));

beforeEach(() => { mockScreens.length = 0; });

describe("tab menu", () => {
  it("has the four tabs in order, the home one without the shared header", async () => {
    await render(<TabsLayout />);
    expect(mockScreens.map((s) => [s.name, s.options.title])).toEqual([["index", "Trang chủ"], ["roadmap", "Lộ trình"], ["games", "Game"], ["me", "Của tôi"]]);
    expect(mockScreens[0]?.options.headerShown).toBe(false);
  });

  it("keeps a label on one line also with a large system font", async () => {
    await render(<TabsLayout />);
    await render(<>{mockLabel?.({ color: "#000000", children: "Trang chủ" })}</>);
    const label = screen.getByText("Trang chủ");
    expect(label.props.numberOfLines).toBe(1);
    expect(label.props.maxFontSizeMultiplier).toBeLessThanOrEqual(1.3);
  });
});
