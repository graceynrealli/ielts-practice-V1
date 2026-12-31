import { DefaultTheme, Tabs, ThemeProvider } from "expo-router";
import { useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HeaderBrand, HeaderStats } from "../../components/app-header";
import { TAB_ICON_BOX, TabIcon } from "../../components/game/tab-icon";
import { Text, useWeightStyle } from "../../components/text";
import { game } from "../../components/theme";

/** Height of the floating menu (dp), and its gap to the screen edges and the system inset. */
const TAB_BAR_HEIGHT = 68;
const TAB_BAR_SIDE_GAP = 14;
const TAB_BAR_BOTTOM_GAP = 8;
const TAB_LABEL_LINE_HEIGHT = 14;
/** Four labels share a narrow bar, so they grow with the system font only this far. */
const TAB_LABEL_MAX_SCALE = 1.3;

/** The area around the floating menu has the colour of the screens. */
const THEME = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: game.bg } };

export default function TabsLayout() {
  const labelWeight = useWeightStyle("900");
  const { bottom } = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();
  // The label grows with the system font size; the bar grows with it so the text is not pushed out.
  const extraLabelHeight = TAB_LABEL_LINE_HEIGHT * Math.max(0, Math.min(fontScale, TAB_LABEL_MAX_SCALE) - 1);
  return (
    <ThemeProvider value={THEME}>
      <Tabs
        screenOptions={{
          headerStyle: { backgroundColor: game.bg },
          headerShadowVisible: false,
          headerTitleAlign: "left",
          headerTitle: () => null,
          headerLeft: () => <HeaderBrand />,
          headerRight: () => <HeaderStats />,
          sceneStyle: { backgroundColor: game.bg },
          tabBarActiveTintColor: game.mintInk,
          tabBarInactiveTintColor: game.muted,
          tabBarLabelPosition: "below-icon",
          tabBarLabel: ({ color, children }) => (
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              maxFontSizeMultiplier={TAB_LABEL_MAX_SCALE}
              style={{ color, fontSize: 11, lineHeight: TAB_LABEL_LINE_HEIGHT, textAlign: "center", ...labelWeight }}
            >
              {children}
            </Text>
          ),
          tabBarIconStyle: TAB_ICON_BOX,
          tabBarActiveBackgroundColor: game.mintSoft,
          tabBarItemStyle: { borderRadius: 22, marginVertical: 4, overflow: "hidden" },
          // In the layout flow, not absolute: the floating look never covers the end of a screen.
          tabBarStyle: {
            height: TAB_BAR_HEIGHT + extraLabelHeight,
            marginHorizontal: TAB_BAR_SIDE_GAP,
            marginBottom: bottom + TAB_BAR_BOTTOM_GAP,
            paddingTop: 0,
            paddingBottom: 0,
            paddingHorizontal: 6,
            backgroundColor: game.card,
            borderWidth: 2,
            borderTopWidth: 2,
            borderRadius: 30,
            borderColor: game.line,
            borderTopColor: game.line,
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: "Trang chủ",
            headerShown: false,
            tabBarAccessibilityLabel: "Trang chủ",
            tabBarIcon: ({ focused }) => <TabIcon name="home" focused={focused} />,
          }}
        />
        <Tabs.Screen
          name="roadmap"
          options={{
            title: "Lộ trình",
            tabBarAccessibilityLabel: "Lộ trình",
            tabBarIcon: ({ focused }) => <TabIcon name="path" focused={focused} />,
          }}
        />
        <Tabs.Screen
          name="games"
          options={{
            title: "Game",
            tabBarAccessibilityLabel: "Game",
            tabBarIcon: ({ focused }) => <TabIcon name="cards" focused={focused} />,
          }}
        />
        <Tabs.Screen
          name="me"
          options={{
            title: "Của tôi",
            tabBarAccessibilityLabel: "Của tôi",
            tabBarIcon: ({ focused }) => <TabIcon name="user" focused={focused} />,
          }}
        />
      </Tabs>
    </ThemeProvider>
  );
}
