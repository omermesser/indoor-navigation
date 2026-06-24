import { Redirect } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import { useAuth } from "@/src/auth/auth-context";

import { useSelectedBuilding } from "@/src/context/selected-building-context";

export default function Index() {
  const { status } = useAuth();
  const { selectedBuildingId, hydrated } = useSelectedBuilding();

  if (status === "loading" || (status === "authenticated" && !hydrated)) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#ffffff",
        }}
      >
        <ActivityIndicator size="large" color="#174c8f" />
      </View>
    );
  }

  if (status !== "authenticated") {
    return <Redirect href="/login" />;
  }

  return <Redirect href={selectedBuildingId ? "/(tabs)" : "/maps"} />;
}
