import * as React from "react";
import { View, Text, StyleSheet } from "react-native";
import Svg, { Polygon, Path } from "react-native-svg";
import { useTheme } from "@/src/hooks/use-theme";

export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      {/* Body — one uniform mint color across both front faces */}
      <Polygon points="13,20 32,34 32,52 13,38" fill="#34c6a6" />
      <Polygon points="32,34 51,20 51,38 32,52" fill="#34c6a6" />
      {/* Top face — slightly darker mint */}
      <Path
        d="M32,6 L51,20 L32,34 L13,20 Z M32,20 L22.5,27 L32,34 L41.5,27 Z"
        fill="#1fb097"
        fillRule="evenodd"
      />
    </Svg>
  );
}

export function Logo({ size = 28, showWordmark = true }: { size?: number; showWordmark?: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={styles.container}>
      <LogoMark size={size} />
      {showWordmark && (
        <View style={styles.wordmarkContainer}>
          <Text style={[styles.indoorText, { color: colors.text }]}>INDOOR</Text>
          <Text style={styles.navText}>NAVIGATION</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  wordmarkContainer: {
    flexDirection: "column",
    justifyContent: "center",
  },
  indoorText: {
    fontSize: 18,
    fontWeight: "800",
    lineHeight: 18,
    color: "#1e293b", // slate-800
    letterSpacing: -0.5,
  },
  navText: {
    fontSize: 9,
    fontWeight: "600",
    lineHeight: 10,
    color: "#0d9488", // brand-600 (teal-600)
    letterSpacing: 2,
  },
});
