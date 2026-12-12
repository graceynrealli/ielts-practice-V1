import { Tabs } from "expo-router";

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarLabelStyle: { fontSize: 14 },
        tabBarStyle: { minHeight: 56 },
        headerTitleStyle: { fontSize: 20 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: "Lộ trình", tabBarAccessibilityLabel: "Lộ trình" }}
      />
      <Tabs.Screen
        name="me"
        options={{ title: "Của tôi", tabBarAccessibilityLabel: "Của tôi" }}
      />
    </Tabs>
  );
}
