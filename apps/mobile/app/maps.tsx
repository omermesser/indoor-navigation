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
  const { setSelectedBuildingId } = useSelectedBuilding();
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
      // The cached map (the one offline-openable building) drives "continue
      // where you left off" — read it straight from the cache, independent of
      // the current selection, so tapping a non-cached recent can't blank it.
      let cancelled = false;
      void (async () => {
        try {
          const cached = await loadCachedBuilding();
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
    }, [refresh]),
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
        <Ionicons name="business-outline" size={20} color="#1cb89a" />
      </View>
      <View style={styles.recentText}>
        <Text style={styles.recentName} numberOfLines={1}>
          {b.name}
        </Text>
        {b.code ? <Text style={styles.recentCode}>{b.code}</Text> : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color="#74b5a5" />
    </Pressable>
  );

  const renderResumeRow = (b: RecentBuilding) => (
    <Pressable
      key={b.id}
      style={[styles.recentRow, styles.resumeRow]}
      onPress={() => openBuilding(b.id)}
    >
      <View style={[styles.recentIcon, styles.resumeIcon]}>
        <Ionicons name="navigate" size={18} color="#ffffff" />
      </View>
      <View style={styles.recentText}>
        <Text style={styles.recentName} numberOfLines={1}>
          {b.name}
        </Text>
        {b.code ? <Text style={styles.recentCode}>{b.code}</Text> : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color="#1cb89a" />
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
          hitSlop={12}
          accessibilityLabel="Log out"
        >
          <Ionicons name="log-out-outline" size={22} color="#74b5a5" />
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
                {renderResumeRow(resume)}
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
    backgroundColor: "#f5faf9",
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
    color: "#0a3d30",
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 13,
    color: "#74b5a5",
    marginTop: 2,
  },
  logoutButton: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 19,
    backgroundColor: "#e6f7f3",
    borderWidth: 1,
    borderColor: "#c3e8e0",
  },
  scrollContent: {
    gap: 16,
  },
  scanButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: "#1cb89a",
    paddingVertical: 20,
    borderRadius: 16,
    shadowColor: "#1cb89a",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.32,
    shadowRadius: 12,
    elevation: 6,
  },
  scanButtonText: {
    color: "#ffffff",
    fontSize: 17,
    fontWeight: "700",
    letterSpacing: 0.2,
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
    color: "#4a7068",
  },
  codeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  codeInput: {
    flex: 1,
    backgroundColor: "#f5faf9",
    borderWidth: 1.5,
    borderColor: "#e8eef4",
    borderRadius: 11,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: "#0a3d30",
  },
  codeButton: {
    backgroundColor: "#1cb89a",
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
    color: "#74b5a5",
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginTop: 4,
  },
  sectionCaption: {
    fontSize: 12,
    color: "#74b5a5",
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
    color: "#74b5a5",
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
    backgroundColor: "#e6f7f3",
    alignItems: "center",
    justifyContent: "center",
  },
  resumeRow: {
    borderWidth: 1.5,
    borderColor: "#c3e8e0",
  },
  resumeIcon: {
    backgroundColor: "#1cb89a",
  },
  recentText: {
    flex: 1,
  },
  recentName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#0a3d30",
  },
  recentCode: {
    fontSize: 12,
    color: "#74b5a5",
    marginTop: 2,
  },
});
