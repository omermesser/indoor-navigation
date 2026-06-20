import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
} from "@react-navigation/native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import "react-native-reanimated";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { useColorScheme } from "@/hooks/use-color-scheme";
import { AuthProvider } from "@/src/auth/auth-context";
import { SelectedPlaceProvider } from "@/src/context/selected-place-context";
import { SelectedBuildingProvider } from "@/src/context/selected-building-context";
import { usePreferences } from "@/src/hooks/use-preferences";

export const unstable_settings = {
  anchor: "(tabs)",
};

function ThemedApp() {
  const osScheme = useColorScheme();
  const { prefs } = usePreferences();

  const scheme =
    prefs.theme === "system" ? osScheme : prefs.theme === "dark" ? "dark" : "light";

  return (
    <ThemeProvider value={scheme === "dark" ? DarkTheme : DefaultTheme}>
      <SelectedBuildingProvider>
        <SelectedPlaceProvider>
          <Stack>
            <Stack.Screen name="index" options={{ headerShown: false }} />
            <Stack.Screen name="login" options={{ headerShown: false }} />
            <Stack.Screen name="sign-up" options={{ headerShown: false }} />
            <Stack.Screen name="maps" options={{ headerShown: false }} />
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="search" options={{ headerShown: false }} />
            <Stack.Screen name="settings" options={{ headerShown: false }} />
            <Stack.Screen
              name="scan"
              options={{ presentation: "modal", headerShown: false }}
            />
            <Stack.Screen
              name="q/[buildingId]/[floorId]/[nodeId]"
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="modal"
              options={{ presentation: "modal", title: "Modal" }}
            />
          </Stack>
          <StatusBar style="auto" />
        </SelectedPlaceProvider>
      </SelectedBuildingProvider>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AuthProvider>
        <ThemedApp />
      </AuthProvider>
    </GestureHandlerRootView>
  );
}
