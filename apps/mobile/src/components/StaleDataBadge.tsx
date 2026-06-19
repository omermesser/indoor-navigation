import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

interface StaleDataBadgeProps {
  /** A loaded floor came from the cache and may be out of date. */
  usingCachedData: boolean;
  /** One or more floors couldn't be loaded at all. */
  hasMissingFloors: boolean;
}

/**
 * Small, low-prominence warning shown only when the displayed map data isn't
 * guaranteed fresh (served from cache) or is incomplete (a floor failed to load).
 * Deliberately unobtrusive — a muted ⚠ that reveals the detail on tap.
 */
export function StaleDataBadge({
  usingCachedData,
  hasMissingFloors,
}: StaleDataBadgeProps) {
  const [open, setOpen] = useState(false);

  if (!usingCachedData && !hasMissingFloors) return null;

  const lines: string[] = [];
  if (usingCachedData) {
    lines.push(
      "Showing saved map data that may not be the latest — navigation could be out of date while a refresh hasn't completed.",
    );
  }
  if (hasMissingFloors) {
    lines.push(
      "Some floors couldn't be loaded, so routes that pass through them may be unavailable.",
    );
  }

  return (
    <View style={styles.wrap}>
      <Pressable
        onPress={() => setOpen((v) => !v)}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel="Map data freshness warning"
        style={styles.iconButton}
      >
        <Text style={styles.icon}>⚠</Text>
      </Pressable>

      {open ? (
        <Pressable style={styles.tooltip} onPress={() => setOpen(false)}>
          <Text style={styles.tooltipText}>{lines.join("\n\n")}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: "relative",
    justifyContent: "center",
  },
  iconButton: {
    paddingHorizontal: 4,
  },
  icon: {
    fontSize: 14,
    color: "#b45309",
    opacity: 0.55,
  },
  tooltip: {
    position: "absolute",
    top: 26,
    right: 0,
    zIndex: 50,
    width: 240,
    borderRadius: 12,
    backgroundColor: "#1f2937",
    paddingVertical: 10,
    paddingHorizontal: 12,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  tooltipText: {
    color: "#f9fafb",
    fontSize: 12,
    lineHeight: 17,
  },
});
