import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import { useAuth } from "@/src/auth/auth-context";
import { useSelectedBuilding } from "@/src/context/selected-building-context";
import {
  recordRecentBuilding,
  useRecentBuildings,
  type RecentBuilding,
} from "@/src/hooks/use-recent-buildings";
import { fetchBuildingByCode } from "@/src/api/maps-client";
import { loadCachedBuilding } from "@/src/hooks/use-map-bootstrap";

export default function MapsHomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, signOut } = useAuth();
  const { selectedBuildingId, setSelectedBuildingId } = useSelectedBuilding();
  const { recents, loaded: recentsLoaded, refresh } = useRecentBuildings();

  const [code, setCode] = useState("");
  const [codeLoading, setCodeLoading] = useState(false);
  const [codeError, setCodeError] = useState("");
  // The cached latest map ("continue"), read from cache on focus.
  const [resume, setResume] = useState<RecentBuilding | null>(null);
  const [resumeLoaded, setResumeLoaded] = useState(false);

  // Recents are written by the bootstrap after a successful open; refresh
  // whenever this screen regains focus so they're current.
  useFocusEffect(
    useCallback(() => {
      refresh();
      // Surface the last-opened building (building:last) from cache so it's
      // reachable offline even if recents was cleared/evicted.
      let cancelled = false;
      void (async () => {
        try {
          if (!selectedBuildingId) {
            if (!cancelled) setResume(null);
            return;
          }
          const cached = await loadCachedBuilding(selectedBuildingId);
          if (cancelled) return;
          setResume(
            cached
              ? { id: cached.id, name: cached.name, code: cached.code }
              : null,
          );
        } finally {
          if (!cancelled) setResumeLoaded(true);
        }
      })();
      return () => {
        cancelled = true;
      };
    }, [refresh, selectedBuildingId]),
  );

  const openBuilding = (id: string) => {
    setSelectedBuildingId(id);
    router.replace("/(tabs)");
  };

  const handleLogout = async () => {
    await signOut();
    // /maps has no auth guard of its own, so navigate explicitly to login.
    router.replace("/login");
  };

  const renderBuildingRow = (b: RecentBuilding) => (
    <Pressable
      key={b.id}
      style={styles.recentRow}
      onPress={() => openBuilding(b.id)}
    >
      <View style={styles.recentIcon}>
        <Ionicons name="business-outline" size={20} color="#174c8f" />
      </View>
      <View style={styles.recentText}>
        <Text style={styles.recentName} numberOfLines={1}>
          {b.name}
        </Text>
        {b.code ? <Text style={styles.recentCode}>{b.code}</Text> : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color="#9aaec4" />
    </Pressable>
  );

  // Recents minus the cached "continue" building (shown separately above).
  const otherRecents = recents.filter((b) => b.id !== resume?.id);
  // Hold the lists until the (sub-frame) local cache reads settle, so the empty
  // state never flashes. No spinner — the reads are too fast to be worth one.
  const cacheReady = recentsLoaded && resumeLoaded;

  const openByCode = async () => {
    const trimmed = code.trim();
    if (!trimmed || codeLoading) return;
    setCodeLoading(true);
    setCodeError("");
    try {
      const building = await fetchBuildingByCode(trimmed);
      await recordRecentBuilding(building);
      openBuilding(building.id);
    } catch (err) {
      const errorCode = (err as { code?: string })?.code;
      setCodeError(
        errorCode === "NOT_FOUND"
          ? "No map found for that code."
          : "Couldn't open the map — check your connection.",
      );
      setCodeLoading(false);
    }
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top + 16 }]}>
      <View style={styles.header}>
        <View style={styles.headerTitleGroup}>
          <Text style={styles.title}>My Maps</Text>
          {user ? (
            <Text style={styles.subtitle} numberOfLines={1}>
              {user.fullName}
            </Text>
          ) : null}
        </View>
        <Pressable
          style={styles.logoutButton}
          onPress={() => {
            void handleLogout();
          }}
          hitSlop={8}
        >
          <Ionicons name="log-out-outline" size={18} color="#174c8f" />
          <Text style={styles.logoutText}>Log out</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 24 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {/* Scan QR */}
        <Pressable style={styles.scanButton} onPress={() => router.push("/scan")}>
          <Ionicons name="qr-code-outline" size={22} color="#ffffff" />
          <Text style={styles.scanButtonText}>Scan a map QR</Text>
        </Pressable>

        {/* Enter code */}
        <View style={styles.codeCard}>
          <Text style={styles.codeLabel}>Have a map code?</Text>
          <View style={styles.codeRow}>
            <TextInput
              style={styles.codeInput}
              placeholder="e.g. CH"
              placeholderTextColor="#b0bec5"
              value={code}
              onChangeText={(v) => {
                setCode(v);
                setCodeError("");
              }}
              autoCapitalize="characters"
              autoCorrect={false}
              returnKeyType="go"
              onSubmitEditing={() => void openByCode()}
            />
            <Pressable
              style={[
                styles.codeButton,
                (!code.trim() || codeLoading) && styles.codeButtonDisabled,
              ]}
              onPress={() => void openByCode()}
              disabled={!code.trim() || codeLoading}
            >
              {codeLoading ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={styles.codeButtonText}>Open</Text>
              )}
            </Pressable>
          </View>
          {codeError ? <Text style={styles.codeError}>{codeError}</Text> : null}
        </View>

        {/* Render the lists only once the local cache reads settle — avoids a
            flash of the empty state; no spinner since the reads are sub-frame. */}
        {cacheReady ? (
          <>
            {resume ? (
              <>
                <Text style={styles.sectionLabel}>
                  Continue where you left off
                </Text>
                {renderBuildingRow(resume)}
              </>
            ) : null}

            {otherRecents.length > 0 ? (
              <>
                <Text style={styles.sectionLabel}>Recent maps</Text>
                <Text style={styles.sectionCaption}>
                  Opening another map needs a connection.
                </Text>
                {otherRecents.map((b) => renderBuildingRow(b))}
              </>
            ) : null}

            {!resume && recents.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="map-outline" size={28} color="#b0bec5" />
                <Text style={styles.emptyTitle}>No maps yet</Text>
                <Text style={styles.emptyHint}>
                  Scan a QR or enter a code to open a map.
                </Text>
              </View>
            ) : null}
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#f7fafc",
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  headerTitleGroup: {
    flexShrink: 1,
  },
  title: {
    fontSize: 26,
    fontWeight: "800",
    color: "#15273d",
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 13,
    color: "#9aaec4",
    marginTop: 2,
  },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: "#eef3f9",
  },
  logoutText: {
    color: "#174c8f",
    fontWeight: "700",
    fontSize: 13,
  },
  scrollContent: {
    gap: 16,
  },
  scanButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: "#174c8f",
    paddingVertical: 16,
    borderRadius: 14,
    shadowColor: "#174c8f",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  scanButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "700",
  },
  codeCard: {
    backgroundColor: "#ffffff",
    borderRadius: 14,
    padding: 16,
    gap: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  codeLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#4a6080",
  },
  codeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  codeInput: {
    flex: 1,
    backgroundColor: "#f7fafc",
    borderWidth: 1.5,
    borderColor: "#e8eef4",
    borderRadius: 11,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: "#15273d",
  },
  codeButton: {
    backgroundColor: "#174c8f",
    paddingHorizontal: 20,
    paddingVertical: 13,
    borderRadius: 11,
    minWidth: 72,
    alignItems: "center",
    justifyContent: "center",
  },
  codeButtonDisabled: {
    opacity: 0.5,
  },
  codeButtonText: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 15,
  },
  codeError: {
    color: "#c0392b",
    fontSize: 13,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: "#9aaec4",
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginTop: 4,
  },
  sectionCaption: {
    fontSize: 12,
    color: "#9aaec4",
    marginTop: -2,
    marginBottom: 2,
  },
  emptyState: {
    alignItems: "center",
    gap: 6,
    paddingVertical: 32,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#6b7f96",
    marginTop: 4,
  },
  emptyHint: {
    fontSize: 13,
    color: "#9aaec4",
    textAlign: "center",
  },
  recentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#ffffff",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  recentIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: "#eef3f9",
    alignItems: "center",
    justifyContent: "center",
  },
  recentText: {
    flex: 1,
  },
  recentName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#15273d",
  },
  recentCode: {
    fontSize: 12,
    color: "#9aaec4",
    marginTop: 2,
  },
});
