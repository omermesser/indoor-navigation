import { Tabs } from "expo-router";

// Single full-screen map. Navigation lives in the in-map hamburger menu
// (Map / Search / Settings), so there's no tab bar to show.
export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false, tabBarStyle: { display: "none" } }}
    >
      <Tabs.Screen name="index" />
    </Tabs>
  );
}
