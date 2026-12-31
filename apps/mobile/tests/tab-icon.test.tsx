import { render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { TabIcon } from "../components/game/tab-icon";

/** Every colour painted by the icon, backgrounds included. */
function paintedColors(): string[] {
  const found: string[] = [];
  const walk = (node: unknown) => {
    if (!node || typeof node !== "object") return;
    const { props, children } = node as { props: { style?: unknown }; children?: unknown[] | null };
    const style = StyleSheet.flatten(props.style as never) as Record<string, unknown> | undefined;
    for (const key of ["backgroundColor", "borderColor", "borderBottomColor"]) {
      if (typeof style?.[key] === "string") found.push(style[key] as string);
    }
    children?.forEach(walk);
  };
  walk(screen.toJSON());
  return found;
}

const isGray = (hex: string) => hex.slice(1, 3) === hex.slice(3, 5) && hex.slice(3, 5) === hex.slice(5, 7);
const frameStyle = () => StyleSheet.flatten(screen.getByTestId("tab-icon-box", { includeHiddenElements: true }).props.style);

describe("TabIcon", () => {
  it.each(["home", "path", "cards", "user"] as const)("paints the %s icon in colour only when its tab is focused", async (name) => {
    const view = await render(<TabIcon name={name} focused />);
    expect(paintedColors().every(isGray)).toBe(false);
    await view.rerender(<TabIcon name={name} focused={false} />);
    expect(paintedColors().length).toBeGreaterThan(0);
    expect(paintedColors().every(isGray)).toBe(true);
  });

  it("draws no background behind the focused icon", async () => {
    await render(<TabIcon name="user" focused />);
    expect(frameStyle().backgroundColor).toBeUndefined();
    expect(frameStyle().borderWidth).toBeUndefined();
  });
});
