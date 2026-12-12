import { render, renderHook } from "@testing-library/react-native";
import type { ReactNode } from "react";
import { StyleSheet } from "react-native";

import { CustomFontContext, Text, TextInput, familyForWeight, useWeightStyle, withFontFamily } from "../components/text";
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

describe("nested Text and inputs", () => {
  const custom = ({ children }: { children: ReactNode }) => (
    <CustomFontContext.Provider value>{children}</CustomFontContext.Provider>
  );

  it("gives a root Text without weight the regular family", async () => {
    const r = await render(<Text>root</Text>, { wrapper: custom });
    expect(StyleSheet.flatten(r.getByText("root").props.style)).toEqual({ fontFamily: font.regular });
  });

  it("leaves nested Text without weight untouched so it inherits the parent", async () => {
    const r = await render(
      <Text style={{ fontWeight: "800" }}>
        parent<Text>child</Text>
      </Text>,
      { wrapper: custom },
    );
    expect(StyleSheet.flatten(r.getByText("child").props.style) ?? {}).toEqual({});
    expect(StyleSheet.flatten(r.getByText(/parent/).props.style)).toEqual({ fontFamily: font.extraBold });
  });

  it("maps nested Text that has its own weight", async () => {
    const r = await render(
      <Text>
        a<Text style={{ fontWeight: "700" }}>b</Text>
      </Text>,
      { wrapper: custom },
    );
    expect(StyleSheet.flatten(r.getByText("b").props.style)).toEqual({ fontFamily: font.bold });
  });

  it("applies the regular family to TextInput and keeps weight without the custom font", async () => {
    const r = await render(<TextInput testID="i" style={{ fontSize: 16 }} />, { wrapper: custom });
    expect(StyleSheet.flatten(r.getByTestId("i").props.style)).toEqual({ fontSize: 16, fontFamily: font.regular });
    const plain = await render(<TextInput testID="p" style={{ fontSize: 16 }} />);
    expect(StyleSheet.flatten(plain.getByTestId("p").props.style)).toEqual({ fontSize: 16 });
  });

  it("useWeightStyle returns family when loaded, weight otherwise", async () => {
    expect((await renderHook(() => useWeightStyle("700"), { wrapper: custom })).result.current).toEqual({ fontFamily: font.bold });
    expect((await renderHook(() => useWeightStyle("700"))).result.current).toEqual({ fontWeight: "700" });
  });
});
