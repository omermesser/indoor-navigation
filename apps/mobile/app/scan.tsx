import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { CameraView, useCameraPermissions } from "expo-camera";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useSelectedPlace } from "@/src/context/selected-place-context";
import { useSelectedBuilding } from "@/src/context/selected-building-context";
import { resolveScannedValue } from "@/src/qr/resolve-qr";

export default function ScanScreen() {
  const router = useRouter();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const insets = useSafeAreaInsets();
  const { place, setPlace, setStart } = useSelectedPlace();
  const { setSelectedBuildingId } = useSelectedBuilding();
  const [permission, requestPermission] = useCameraPermissions();
  const [error, setError] = useState<string | null>(null);
  // Camera fires onBarcodeScanned continuously; this lock makes us act once.
  const handledRef = useRef(false);

  // Ask for camera access on first open.
  const askedRef = useRef(false);
  useEffect(() => {
    if (askedRef.current) return;
    if (permission && !permission.granted && permission.canAskAgain) {
      askedRef.current = true;
      void requestPermission();
    }
  }, [permission, requestPermission]);

  async function handleScanned(value: string): Promise<void> {
    if (handledRef.current) return;
    handledRef.current = true;
    setError(null);

    const result = await resolveScannedValue(value);
    if (result.ok) {
      // Honor the QR's building: switch to it (the bootstrap loads it), set the
      // scanned node as the start, and land on the map.
      setSelectedBuildingId(result.place.buildingId);
      setStart(result.place);
      if (from === "map" && router.canGoBack()) {
        router.back();
      } else {
        router.navigate("/(tabs)");
      }
      return;
    }

    setError(
      result.reason === "offline"
        ? "Connect to load this floor, then scan again."
        : "Unknown or unrecognized QR code.",
    );
  }

  function scanAgain(): void {
    setError(null);
    handledRef.current = false;
  }

  if (!permission) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color="#ffffff" />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <Text style={styles.permissionText}>
          Camera access is needed to scan location QR codes.
        </Text>
        <Pressable style={styles.button} onPress={requestPermission}>
          <Text style={styles.buttonText}>Grant permission</Text>
        </Pressable>
        <Pressable style={styles.linkButton} onPress={() => router.back()}>
          <Text style={styles.linkText}>Cancel</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
        onBarcodeScanned={({ data }) => {
          void handleScanned(data);
        }}
      />

      <View style={[styles.overlay, { paddingTop: insets.top + 16 }]}>
        <Text style={styles.title}>Scan a location QR</Text>

        <View style={styles.frameWrap}>
          <View style={styles.frameZone}>
            <View style={styles.frame} />

            <View style={styles.caption}>
              {error ? (
                <View style={styles.messageBox}>
                  <Text style={styles.errorText}>{error}</Text>
                  <Pressable style={styles.button} onPress={scanAgain}>
                    <Text style={styles.buttonText}>Scan again</Text>
                  </Pressable>
                </View>
              ) : (
                <Text style={styles.hint}>
                  Point your camera at a QR sticker
                </Text>
              )}
            </View>
          </View>
        </View>

        <Pressable
          style={[styles.closeButton, { bottom: insets.bottom + 24 }]}
          onPress={() => router.back()}
        >
          <Text style={styles.closeText}>Close</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000000",
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    padding: 24,
    backgroundColor: "#0b1622",
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    paddingHorizontal: 24,
  },
  title: {
    color: "#ffffff",
    fontSize: 18,
    fontWeight: "700",
    textShadowColor: "rgba(0,0,0,0.6)",
    textShadowRadius: 6,
  },
  frameWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    // Bias the reticle slightly above true center — the ergonomic sweet spot
    // for aiming, and it leaves the lower area for the hint + Close control.
    paddingBottom: 96,
  },
  frameZone: {
    width: 240,
    height: 240,
  },
  frame: {
    width: 240,
    height: 240,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: "rgba(255,255,255,0.9)",
  },
  caption: {
    position: "absolute",
    top: "100%",
    left: 0,
    right: 0,
    alignItems: "center",
  },
  hint: {
    marginTop: 24,
    color: "#ffffff",
    fontSize: 15,
    textAlign: "center",
    textShadowColor: "rgba(0,0,0,0.6)",
    textShadowRadius: 6,
  },
  messageBox: {
    marginTop: 24,
    alignItems: "center",
    gap: 12,
    backgroundColor: "rgba(0,0,0,0.55)",
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 12,
  },
  errorText: {
    color: "#ffd9d9",
    fontSize: 15,
    textAlign: "center",
  },
  permissionText: {
    color: "#ffffff",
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
  linkButton: {
    paddingVertical: 8,
  },
  linkText: {
    color: "#9aaec4",
    fontSize: 15,
  },
  closeButton: {
    position: "absolute",
    alignSelf: "center",
    backgroundColor: "rgba(255,255,255,0.16)",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
  },
  closeText: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 15,
  },
});
