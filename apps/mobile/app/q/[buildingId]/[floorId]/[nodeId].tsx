import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { buildQrUrl } from "@indoor/map-types";

import { useSelectedPlace } from "@/src/context/selected-place-context";
import { useSelectedBuilding } from "@/src/context/selected-building-context";
import { resolveScannedValue } from "@/src/qr/resolve-qr";

/**
 * Deep-link target for `indoornav://q/<buildingId>/<floorId>/<nodeId>` — the
 * URL encoded in a physical QR sticker. Resolves the node, sets it as the
 * navigation start, and returns to the map. Shown on a cold start when the
 * phone's native camera opens the app from a sticker.
 */
export default function QrDeepLinkScreen() {
  const router = useRouter();
  const { buildingId, floorId, nodeId } = useLocalSearchParams<{
    buildingId: string;
    floorId: string;
    nodeId: string;
  }>();
  const { place, setPlace, setStart } = useSelectedPlace();
  const { setSelectedBuildingId } = useSelectedBuilding();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isActive = true;

    async function run(): Promise<void> {
      if (!buildingId || !floorId || !nodeId) {
        if (isActive) setError("Unknown or unrecognized QR code.");
        return;
      }

      const result = await resolveScannedValue(
        buildQrUrl(buildingId, floorId, nodeId),
      );
      if (!isActive) return;

      if (result.ok) {
        setSelectedBuildingId(result.place.buildingId);
        setStart(result.place);
        router.replace("/(tabs)");
      } else {
        setError(
          result.reason === "offline"
            ? "Connect to load this floor, then scan again."
            : "Unknown or unrecognized QR code.",
        );
      }
    }

    void run();
    return () => {
      isActive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buildingId, floorId, nodeId]);

  return (
    <View style={styles.container}>
      {error ? (
        <>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable style={styles.button} onPress={() => router.replace("/")}>
            <Text style={styles.buttonText}>Back to map</Text>
          </Pressable>
        </>
      ) : (
        <>
          <ActivityIndicator size="large" color="#174c8f" />
          <Text style={styles.loadingText}>Locating you…</Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    padding: 24,
    backgroundColor: "#f7fafc",
  },
  loadingText: {
    color: "#244768",
    fontSize: 15,
  },
  errorText: {
    color: "#792f2f",
    fontSize: 16,
    textAlign: "center",
  },
  button: {
    backgroundColor: "#174c8f",
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 10,
  },
  buttonText: {
    color: "#ffffff",
    fontWeight: "700",
  },
});
