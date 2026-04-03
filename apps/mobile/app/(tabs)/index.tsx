import { useMemo } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";

import SkiaMapCanvas from "@/src/components/map/skia-map-canvas";
import { getApiBaseUrl } from "@/src/api/maps-client";
import { useMapBootstrap } from "@/src/hooks/use-map-bootstrap";

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

export default function HomeScreen() {
  const { width } = useWindowDimensions();
  const {
    status,
    errorMessage,
    building,
    floor,
    nodes,
    edges,
    pois,
    anchors,
    reload,
  } = useMapBootstrap();

  const canvasWidth = useMemo(() => {
    return Math.max(300, Math.min(width - 24, 900));
  }, [width]);

  const canvasHeight = useMemo(() => {
    return Math.round(canvasWidth * 0.62);
  }, [canvasWidth]);

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.title}>Indoor Map Bootstrap</Text>
      <Text style={styles.subtitle}>API Base URL: {getApiBaseUrl()}</Text>

      {status === "loading" ? (
        <View style={styles.statusRow}>
          <ActivityIndicator size="small" color="#174c8f" />
          <Text style={styles.statusText}>Loading map data...</Text>
        </View>
      ) : null}

      {status === "error" ? (
        <View style={styles.errorPanel}>
          <Text style={styles.errorTitle}>Failed to load map data</Text>
          <Text style={styles.errorMessage}>
            {errorMessage ?? "Unknown error"}
          </Text>
          <Pressable style={styles.reloadButton} onPress={reload}>
            <Text style={styles.reloadButtonText}>Retry</Text>
          </Pressable>
        </View>
      ) : null}

      <View style={styles.headerMeta}>
        <Text style={styles.metaText}>Building: {building?.name ?? "-"}</Text>
        <Text style={styles.metaText}>Floor: {floor?.name ?? "-"}</Text>
      </View>

      <View style={styles.statsGrid}>
        <StatCard label="Nodes" value={nodes.length} />
        <StatCard label="Edges" value={edges.length} />
        <StatCard label="POIs" value={pois.length} />
        <StatCard label="Anchors" value={anchors.length} />
      </View>

      <SkiaMapCanvas
        width={canvasWidth}
        height={canvasHeight}
        mapImageUrl={floor?.mapImageUrl}
        nodes={nodes}
        edges={edges}
      />

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>POIs</Text>
        {pois.length === 0 ? (
          <Text style={styles.sectionItem}>No points of interest.</Text>
        ) : (
          pois.map((poi) => (
            <Text key={poi.id} style={styles.sectionItem}>
              {poi.name} ({poi.category ?? "uncategorized"})
            </Text>
          ))
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Anchors</Text>
        {anchors.length === 0 ? (
          <Text style={styles.sectionItem}>
            No anchors (expected for tiny seed).
          </Text>
        ) : (
          anchors.map((anchor) => (
            <Text key={anchor.id} style={styles.sectionItem}>
              {anchor.code}
            </Text>
          ))
        )}
      </View>

      <Pressable style={styles.reloadButton} onPress={reload}>
        <Text style={styles.reloadButtonText}>Reload Data</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 12,
    gap: 12,
    backgroundColor: "#f7fafc",
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: "#15273d",
  },
  subtitle: {
    fontSize: 13,
    color: "#45607d",
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  statusText: {
    color: "#244768",
    fontSize: 14,
  },
  errorPanel: {
    borderWidth: 1,
    borderColor: "#d88b8b",
    backgroundColor: "#ffe9e9",
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  errorTitle: {
    color: "#6f1f1f",
    fontWeight: "700",
  },
  errorMessage: {
    color: "#792f2f",
  },
  headerMeta: {
    gap: 4,
  },
  metaText: {
    color: "#1d3654",
    fontSize: 14,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  statCard: {
    width: 96,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#d4deea",
    backgroundColor: "#ffffff",
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  statLabel: {
    fontSize: 12,
    color: "#5f7390",
  },
  statValue: {
    fontSize: 20,
    color: "#173f6c",
    fontWeight: "700",
  },
  section: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#d6e0ea",
    backgroundColor: "#ffffff",
    padding: 12,
    gap: 6,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1f3c5a",
  },
  sectionItem: {
    color: "#324f6e",
    fontSize: 14,
  },
  reloadButton: {
    alignSelf: "flex-start",
    backgroundColor: "#174c8f",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  reloadButtonText: {
    color: "#ffffff",
    fontWeight: "700",
  },
});
