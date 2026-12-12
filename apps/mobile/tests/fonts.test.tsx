import { render } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { CustomFontContext, Text, familyForWeight, withFontFamily } from "../components/text";
import { font } from "../components/theme";
import { fontSources, resolveFontState } from "../lib/fonts";

describe("font map", () => {
  it("maps every weight used in styles to a registered family", () => {
    expect(familyForWeight("600")).toBe(font.regular);
    expect(familyForWeight(undefined)).toBe(font.regular);
    expect(familyForWeight("700")).toBe(font.bold);
    expect(familyForWeight("800")).toBe(font.extraBold);
    expect(familyForWeight("900")).toBe(font.black);
    for (const name of Object.values(font)) expect(fontSources).toHaveProperty(name);
  });

  it("replaces fontWeight with fontFamily", () => {
    const style = withFontFamily({ fontSize: 16, fontWeight: "900" });
    expect(style).toEqual({ fontSize: 16, fontFamily: font.black });
  });
});

describe("font loading fallback", () => {
  it("waits while loading, then uses Nunito once loaded", () => {
    expect(resolveFontState({ loaded: false, error: null }, false)).toEqual({ ready: false, useCustom: false });
    expect(resolveFontState({ loaded: true, error: null }, false)).toEqual({ ready: true, useCustom: true });
  });
  it("falls back to the system font on error or timeout", () => {
    expect(resolveFontState({ loaded: false, error: new Error("x") }, false)).toEqual({ ready: true, useCustom: false });
    expect(resolveFontState({ loaded: false, error: null }, true)).toEqual({ ready: true, useCustom: false });
  });
});

describe("Text wrapper", () => {
  it("keeps fontWeight without the custom font and swaps to family with it", async () => {
    const plain = await render(<Text style={{ fontWeight: "800" }}>a</Text>);
    expect(StyleSheet.flatten(plain.getByText("a").props.style)).toEqual({ fontWeight: "800" });
    const custom = await render(
      <CustomFontContext.Provider value>
        <Text style={{ fontWeight: "800" }}>b</Text>
      </CustomFontContext.Provider>,
    );
    expect(StyleSheet.flatten(custom.getByText("b").props.style)).toEqual({ fontFamily: font.extraBold });
  });
});
