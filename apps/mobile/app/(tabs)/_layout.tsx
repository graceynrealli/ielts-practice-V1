import { Tabs } from "expo-router";
import { HeaderBrand, HeaderStreak } from "../../components/app-header";
import { HomeIcon, UserIcon } from "../../components/game/icons";
import { useWeightStyle } from "../../components/text";
import { game } from "../../components/theme";

export default function TabsLayout() {
  const labelWeight = useWeightStyle("900");
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: game.bg },
        headerShadowVisible: false,
        headerTitleAlign: "left",
        headerTitle: () => null,
        headerLeft: () => <HeaderBrand />,
        headerRight: () => <HeaderStreak />,
        sceneStyle: { backgroundColor: game.bg },
        tabBarActiveTintColor: game.mintInk,
        tabBarInactiveTintColor: game.muted,
        tabBarActiveBackgroundColor: game.mintSoft,
        tabBarLabelStyle: { fontSize: 14, ...labelWeight },
        tabBarStyle: { minHeight: 68, paddingTop: 4, paddingBottom: 6, backgroundColor: game.card, borderTopWidth: 2, borderTopColor: game.line },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Lộ trình",
          tabBarAccessibilityLabel: "Lộ trình",
          tabBarIcon: ({ color }) => <HomeIcon color={color} />,
        }}
      />
      <Tabs.Screen
        name="me"
        options={{
          title: "Của tôi",
          tabBarAccessibilityLabel: "Của tôi",
          tabBarIcon: ({ color }) => <UserIcon color={color} />,
        }}
      />
    </Tabs>
  );
}
