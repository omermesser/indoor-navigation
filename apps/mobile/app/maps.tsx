import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentRef,
} from "react";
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
import ReanimatedSwipeable from "react-native-gesture-handler/ReanimatedSwipeable";

import { useAuth } from "@/src/auth/auth-context";
import { useSelectedBuilding } from "@/src/context/selected-building-context";
import {
  recordRecentBuilding,
  useRecentBuildings,
  type RecentBuilding,
} from "@/src/hooks/use-recent-buildings";
import { fetchBuildingByCode } from "@/src/api/maps-client";
import { loadCachedBuilding } from "@/src/hooks/use-map-bootstrap";
import { useTheme } from "@/src/hooks/use-theme";

const AUTO_CLOSE_MS = 5000;

type Colors = ReturnType<typeof useTheme>["colors"];

function BuildingRow({
  b,
  colors,
  onPress,
  onDelete,
}: {
  b: RecentBuilding;
  colors: Colors;
  onPress: () => void;
  onDelete: () => void;
}) {
  const swipeRef = useRef<ComponentRef<typeof ReanimatedSwipeable>>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [actionsVisible, setActionsVisible] = useState(true);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    [],
  );

  return (
    <ReanimatedSwipeable
      ref={swipeRef}
      renderRightActions={() => (
        <Pressable
          style={[styles.deleteAction, !actionsVisible && { opacity: 0 }]}
          onPress={onDelete}
        >
          <Ionicons name="trash-outline" size={20} color="#fff" />
        </Pressable>
      )}
      friction={2}
      rightThreshold={40}
      onSwipeableOpen={() => {
        timerRef.current = setTimeout(() => {
          setActionsVisible(false);
          swipeRef.current?.close();
        }, AUTO_CLOSE_MS);
      }}
      onSwipeableClose={() => {
        if (timerRef.current) {
          clearTimeout(timerRef.current);
          timerRef.current = null;
        }
        setActionsVisible(true);
      }}
    >
      <Pressable
        style={[styles.recentRow, { backgroundColor: colors.surface }]}
        onPress={onPress}
      >
        <View
          style={[styles.recentIcon, { backgroundColor: colors.surfaceAlt }]}
        >
          <Ionicons name="business-outline" size={20} color={colors.accent} />
        </View>
        <View style={styles.recentText}>
          <Text
            style={[styles.recentName, { color: colors.text }]}
            numberOfLines={1}
          >
            {b.name}
          </Text>
          {b.code ? (
            <Text style={[styles.recentCode, { color: colors.textMuted }]}>
              {b.code}
            </Text>
          ) : null}
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
      </Pressable>
    </ReanimatedSwipeable>
  );
}

function ResumeRow({
  b,
  colors,
  onPress,
  onDelete,
}: {
  b: RecentBuilding;
  colors: Colors;
  onPress: () => void;
  onDelete: () => void;
}) {
  const swipeRef = useRef<ComponentRef<typeof ReanimatedSwipeable>>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [actionsVisible, setActionsVisible] = useState(true);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    [],
  );

  return (
    <ReanimatedSwipeable
      ref={swipeRef}
      renderRightActions={() => (
        <Pressable
          style={[styles.deleteAction, !actionsVisible && { opacity: 0 }]}
          onPress={onDelete}
        >
          <Ionicons name="trash-outline" size={20} color="#fff" />
        </Pressable>
      )}
      friction={2}
      rightThreshold={40}
      onSwipeableOpen={() => {
        timerRef.current = setTimeout(() => {
          setActionsVisible(false);
          swipeRef.current?.close();
        }, AUTO_CLOSE_MS);
      }}
      onSwipeableClose={() => {
        if (timerRef.current) {
          clearTimeout(timerRef.current);
          timerRef.current = null;
        }
        setActionsVisible(true);
      }}
    >
      <Pressable
        style={[
          styles.recentRow,
          styles.resumeRow,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
        onPress={onPress}
      >
        <View style={[styles.recentIcon, styles.resumeIcon]}>
          <Ionicons name="navigate" size={18} color="#ffffff" />
        </View>
        <View style={styles.recentText}>
          <Text
            style={[styles.recentName, { color: colors.text }]}
            numberOfLines={1}
          >
            {b.name}
          </Text>
          {b.code ? (
            <Text style={[styles.recentCode, { color: colors.textMuted }]}>
              {b.code}
            </Text>
          ) : null}
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.accent} />
      </Pressable>
    </ReanimatedSwipeable>
  );
}

export default function MapsHomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, signOut } = useAuth();
  const { setSelectedBuildingId } = useSelectedBuilding();
  const {
    recents,
    loaded: recentsLoaded,
    refresh,
    removeRecent,
  } = useRecentBuildings();
  const { colors } = useTheme();

  const [code, setCode] = useState("");
  const [codeLoading, setCodeLoading] = useState(false);
  const [codeError, setCodeError] = useState("");
  const [resume, setResume] = useState<RecentBuilding | null>(null);
  const [resumeLoaded, setResumeLoaded] = useState(false);

  useFocusEffect(
    useCallback(() => {
      refresh();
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
    router.replace("/login");
  };

  const otherRecents = recents.filter((b) => b.id !== resume?.id);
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
    <View
      style={[
        styles.root,
        { backgroundColor: colors.bg, paddingTop: insets.top + 16 },
      ]}
    >
      <View style={styles.header}>
        <View style={styles.headerTitleGroup}>
          <Text style={[styles.title, { color: colors.text }]}>My Maps</Text>
          {user ? (
            <Text
              style={[styles.subtitle, { color: colors.textMuted }]}
              numberOfLines={1}
            >
              {user.fullName}
            </Text>
          ) : null}
        </View>
        <Pressable
          style={[
            styles.logoutButton,
            { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
          ]}
          onPress={() => {
            void handleLogout();
          }}
          hitSlop={12}
          accessibilityLabel="Log out"
        >
          <Ionicons name="log-out-outline" size={22} color={colors.textMuted} />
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
        <Pressable
          style={styles.scanButton}
          onPress={() => router.push("/scan")}
        >
          <Ionicons name="qr-code-outline" size={22} color="#ffffff" />
          <Text style={styles.scanButtonText}>Scan a map QR</Text>
        </Pressable>

        {/* Enter code */}
        <View style={[styles.codeCard, { backgroundColor: colors.surface }]}>
          <Text style={[styles.codeLabel, { color: colors.textSecondary }]}>
            Have a map code?
          </Text>
          <View style={styles.codeRow}>
            <TextInput
              style={[
                styles.codeInput,
                {
                  backgroundColor: colors.inputBg,
                  borderColor: colors.inputBorder,
                  color: colors.text,
                },
              ]}
              placeholder="e.g. CHT"
              placeholderTextColor={colors.placeholder}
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
          {codeError ? (
            <Text style={[styles.codeError, { color: colors.danger }]}>
              {codeError}
            </Text>
          ) : null}
        </View>

        {cacheReady ? (
          <>
            {resume ? (
              <>
                <Text
                  style={[styles.sectionLabel, { color: colors.textMuted }]}
                >
                  Continue where you left off
                </Text>
                <ResumeRow
                  b={resume}
                  colors={colors}
                  onPress={() => openBuilding(resume.id)}
                  onDelete={() => {
                    setResume(null);
                    void removeRecent(resume.id);
                  }}
                />
              </>
            ) : null}

            {otherRecents.length > 0 ? (
              <>
                <Text
                  style={[styles.sectionLabel, { color: colors.textMuted }]}
                >
                  Recent maps
                </Text>
                <Text
                  style={[styles.sectionCaption, { color: colors.textMuted }]}
                >
                  Opening another map needs a connection.
                </Text>
                {otherRecents.map((b) => (
                  <BuildingRow
                    key={b.id}
                    b={b}
                    colors={colors}
                    onPress={() => openBuilding(b.id)}
                    onDelete={() => void removeRecent(b.id)}
                  />
                ))}
              </>
            ) : null}

            {!resume && recents.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons
                  name="map-outline"
                  size={28}
                  color={colors.textMuted}
                />
                <Text
                  style={[styles.emptyTitle, { color: colors.textSecondary }]}
                >
                  No maps yet
                </Text>
                <Text style={[styles.emptyHint, { color: colors.textMuted }]}>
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

    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 13,

    marginTop: 2,
  },
  logoutButton: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 19,
    borderWidth: 1,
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
  },
  codeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  codeInput: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: 11,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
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
    fontSize: 13,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: "700",

    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginTop: 4,
  },
  sectionCaption: {
    fontSize: 12,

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

    marginTop: 4,
  },
  emptyHint: {
    fontSize: 13,

    textAlign: "center",
  },
  recentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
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

    alignItems: "center",
    justifyContent: "center",
  },
  resumeRow: {
    borderWidth: 1.5,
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
  },
  recentCode: {
    fontSize: 12,
    marginTop: 2,
  },
  deleteAction: {
    backgroundColor: "#e53935",
    justifyContent: "center",
    alignItems: "center",
    width: 72,
    borderRadius: 12,
    marginLeft: 8,
  },
});
