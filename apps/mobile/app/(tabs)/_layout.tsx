import { Tabs } from "expo-router";
import { useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HeaderBrand, HeaderStats } from "../../components/app-header";
import { TAB_ICON_BOX, TabIcon } from "../../components/game/tab-icon";
import { useWeightStyle } from "../../components/text";
import { game } from "../../components/theme";

/** Height of the tab bar above the system inset (dp). */
const TAB_BAR_HEIGHT = 50;
const TAB_LABEL_LINE_HEIGHT = 14;

export default function TabsLayout() {
  const labelWeight = useWeightStyle("900");
  const { bottom } = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();
  // The label grows with the system font size; the bar grows with it so the text is not pushed out.
  const extraLabelHeight = TAB_LABEL_LINE_HEIGHT * Math.max(0, fontScale - 1);
  return (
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
        tabBarLabelStyle: { fontSize: 11, lineHeight: TAB_LABEL_LINE_HEIGHT, ...labelWeight },
        tabBarIconStyle: TAB_ICON_BOX,
        tabBarStyle: {
          height: TAB_BAR_HEIGHT + extraLabelHeight + bottom,
          paddingTop: 0,
          paddingBottom: bottom,
          backgroundColor: game.card,
          borderTopWidth: 2,
          borderTopLeftRadius: 20,
          borderTopRightRadius: 20,
          borderTopColor: game.line,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Lộ trình",
          tabBarAccessibilityLabel: "Lộ trình",
          tabBarIcon: ({ focused }) => <TabIcon name="home" focused={focused} />,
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
  );
}
