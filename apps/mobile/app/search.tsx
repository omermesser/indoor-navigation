import { useEffect, useRef, useState, type ComponentRef } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  type ImageSourcePropType,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import ReanimatedSwipeable from "react-native-gesture-handler/ReanimatedSwipeable";
import type { SearchResult } from "@indoor/map-types";

import { IconSymbol } from "@/components/ui/icon-symbol";
import { HamburgerMenu } from "@/src/components/HamburgerMenu";
import { useSearch } from "@/src/hooks/use-search";
import { useTagResults } from "@/src/hooks/use-tag-results";
import { useRecentSearches } from "@/src/hooks/use-recent-searches";
import { useFavorites } from "@/src/hooks/use-favorites";
import { useSelectedPlace } from "@/src/context/selected-place-context";
import { useSelectedBuilding } from "@/src/context/selected-building-context";
import { usePreferences } from "@/src/hooks/use-preferences";
import { useTheme } from "@/src/hooks/use-theme";

type Tab = "all" | "favorites";

const FILTERS: {
  tag: string;
  label: string;
  image: ImageSourcePropType;
  color: string;
  bg: string;
  darkBg: string;
  tintColor?: string;
}[] = [
  { tag: "food",        label: "Food",        image: require("@/assets/images/food-icon.png"),        color: "#E63333", bg: "#FFF0F0", darkBg: "#2a1010" },
  { tag: "parking",     label: "Parking",     image: require("@/assets/images/parking-icon.png"),     color: "#1560CC", bg: "#E8F0FF", darkBg: "#0d1a30" },
  { tag: "departments", label: "Departments", image: require("@/assets/images/departments-icon.png"), color: "#1A3080", bg: "#E8EEFF", darkBg: "#0d1428" },
  { tag: "rooms",       label: "Rooms",       image: require("@/assets/images/rooms-icon.png"),       color: "#7A8FA6", bg: "#F0F4F8", darkBg: "#1a2230" },
  { tag: "labs",        label: "Labs",        image: require("@/assets/images/labs-icon.png"),        color: "#C41E3A", bg: "#FFF0F2", darkBg: "#2a1015" },
  { tag: "information", label: "Information", image: require("@/assets/images/info-icon.png"),        color: "#FF9500", bg: "#FFF5E8", darkBg: "#2a1f08", tintColor: "#FF9500" },
];

export default function SearchScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { mode } = useLocalSearchParams<{ mode?: "start" }>();
  const isStartMode = mode === "start";
  const [query, setQuery] = useState("");
  const [activeTab, setActiveTab] = useState<Tab>("all");
  const [activeFilter, setActiveFilter] = useState<string | null>(null);
  const { colors, scheme } = useTheme();

  const isIdle = query.trim().length < 2;

  const { selectedBuildingId, setSelectedBuildingId } = useSelectedBuilding();
  const buildingScope = selectedBuildingId ?? undefined;

  const { results, status } = useSearch(query, buildingScope);
  const { tagResults, tagStatus } = useTagResults(
    isIdle ? activeFilter : null,
    buildingScope,
  );
  const { recents, addRecent, removeRecent, clearAll } = useRecentSearches();
  const { favorites, isFavorite, toggleFavorite } = useFavorites();
  const { prefs } = usePreferences();

  const { setPlace, setStart, setIsSelectingStart } = useSelectedPlace();

  const visibleRecents = prefs.showOtherBuildingRecents
    ? recents
    : recents.filter((r) => r.buildingId === selectedBuildingId);

  function handleSelect(item: SearchResult) {
    addRecent(item);
    
    const targetBuildingId = item.buildingId || selectedBuildingId;
    if (targetBuildingId && targetBuildingId !== selectedBuildingId) {
      setSelectedBuildingId(targetBuildingId);
    }
    
    if (isStartMode) {
      setStart(placeFrom(item));
      setIsSelectingStart(false);
      router.back();
    } else {
      setPlace(placeFrom(item));
      router.back();
    }
  }

  function placeFrom(result: SearchResult) {
    return {
      id: result.id,
      kind: result.kind,
      buildingId: result.buildingId || (selectedBuildingId ?? ""),
      floorId: result.floorId,
      nodeId: result.nodeId,
      name: result.name,
    };
  }

  function applyFilter(list: SearchResult[]): SearchResult[] {
    if (!activeFilter) return list;
    return list.filter((item) => item.tags?.includes(activeFilter));
  }

  function toggleFilter(tag: string) {
    setActiveFilter((prev) => (prev === tag ? null : tag));
  }

  return (
    <View
      style={[
        styles.screen,
        { backgroundColor: colors.bg, paddingTop: insets.top + 12, paddingBottom: insets.bottom + 12 },
      ]}
    >
      <View style={styles.topRow}>
        <Pressable
          style={[styles.backButton, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}
          onPress={() => router.back()}
          hitSlop={8}
          accessibilityLabel="Go back"
        >
          <IconSymbol name="chevron.left" size={20} color={colors.accent} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]}>
          {isStartMode ? "Choose a starting point" : "Search"}
        </Text>
        <HamburgerMenu />
      </View>

      <View style={[styles.searchBarContainer, { backgroundColor: colors.surface }]}>
        <IconSymbol name="magnifyingglass" size={18} color={colors.textMuted} />
        <TextInput
          style={[styles.searchInput, { color: colors.text }]}
          placeholder={isStartMode ? "Search starting point" : "Search"}
          placeholderTextColor={colors.textMuted}
          autoFocus
          value={query}
          onChangeText={setQuery}
        />
        {isStartMode && (
          <Pressable onPress={() => router.push("/scan")} style={styles.scanButton}>
            <IconSymbol name="qrcode.viewfinder" size={20} color="#74b5a5" />
          </Pressable>
        )}
      </View>
      
      {isStartMode && isIdle && (
        <Pressable 
          style={styles.selectFromMapBtn} 
          onPress={() => {
            setIsSelectingStart(true);
            router.back();
          }}
        >
          <IconSymbol name="map" size={18} color="#1cb89a" />
          <Text style={[styles.selectFromMapText, { color: "#1cb89a" }]}>Select from map</Text>
        </Pressable>
      )}

      {/* Tab bar */}
      <View style={styles.tabRow}>
        <Pressable
          style={[styles.tab, { backgroundColor: colors.accentBg }, activeTab === "all" && styles.tabActive]}
          onPress={() => setActiveTab("all")}
        >
          <Text style={[styles.tabText, { color: colors.textMuted }, activeTab === "all" && styles.tabTextActive]}>
            All
          </Text>
        </Pressable>
        <Pressable
          style={[styles.tabFavorites, activeTab === "favorites" && styles.tabActiveFavorites]}
          onPress={() => setActiveTab("favorites")}
        >
          <IconSymbol
            name="star.fill"
            size={13}
            color={activeTab === "favorites" ? "#ffffff" : "#FFD000"}
          />
          <Text
            style={[
              styles.tabText,
              activeTab === "favorites" ? styles.tabTextActiveFavorites : styles.tabTextFavorites,
            ]}
          >
            Favorites
          </Text>
        </Pressable>
      </View>

      {/* Filter chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
        contentContainerStyle={styles.filterRow}
      >
        {FILTERS.map((f) => {
          const active = activeFilter === f.tag;
          const chipBg = active ? f.color : (scheme === "dark" ? f.darkBg : f.bg);
          return (
            <Pressable
              key={f.tag}
              style={[styles.filterChip, { backgroundColor: chipBg }]}
              onPress={() => toggleFilter(f.tag)}
            >
              <Image
                source={f.image}
                style={[
                  styles.filterIcon,
                  f.tintColor ? { tintColor: active ? "#ffffff" : f.tintColor } : undefined,
                ]}
              />
              <Text style={[styles.filterLabel, { color: active ? "#ffffff" : f.color }]}>
                {f.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Content */}
      {activeTab === "favorites" && (
        <View style={styles.listContainer}>
          <FlatList
            data={applyFilter(favorites)}
            keyboardShouldPersistTaps="handled"
            keyExtractor={(item) => `fav:${item.kind}:${item.id}`}
            renderItem={({ item }) => (
              <ResultRow
                item={item}
                onPress={() => handleSelect(item)}
                isFavorite={isFavorite(item)}
                onToggleFavorite={() => toggleFavorite(item)}
                colors={colors}
              />
            )}
            ListEmptyComponent={
              <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                {activeFilter ? "No favorites match this filter" : "No favorites yet"}
              </Text>
            }
          />
        </View>
      )}

      {activeTab === "all" && (
        <>
          {query.trim().length === 1 && (
            <Text style={[styles.hintText, { color: colors.textMuted }]}>Type at least 2 characters to search</Text>
          )}

          {isIdle && activeFilter && (
            <View style={styles.listContainer}>
              {tagStatus === "loading" ? (
                <ActivityIndicator size="small" color={colors.accent} style={styles.loader} />
              ) : (
                <FlatList
                  data={tagResults}
                  keyboardShouldPersistTaps="handled"
                  keyExtractor={(item) => `tag:${item.kind}:${item.id}`}
                  renderItem={({ item }) => (
                    <ResultRow
                      item={item}
                      onPress={() => handleSelect(item)}
                      isFavorite={isFavorite(item)}
                      onToggleFavorite={() => toggleFavorite(item)}
                      colors={colors}
                    />
                  )}
                  ListEmptyComponent={
                    <Text style={[styles.emptyText, { color: colors.textMuted }]}>No places found</Text>
                  }
                />
              )}
            </View>
          )}

          {isIdle && !activeFilter && visibleRecents.length > 0 && (
            <View style={styles.listContainer}>
              <View style={styles.recentsHeader}>
                <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>Recents</Text>
                <Pressable onPress={clearAll} hitSlop={8}>
                  <Text style={[styles.clearAllText, { color: colors.accent }]}>Clear</Text>
                </Pressable>
              </View>
              <FlatList
                data={visibleRecents}
                keyboardShouldPersistTaps="handled"
                keyExtractor={(item) => `recent:${item.kind}:${item.id}`}
                renderItem={({ item }) => (
                  <SwipeableResultRow
                    item={item}
                    onPress={() => handleSelect(item)}
                    onDelete={() => removeRecent(item.id, item.kind)}
                    isFavorite={isFavorite(item)}
                    onToggleFavorite={() => toggleFavorite(item)}
                    colors={colors}
                  />
                )}
              />
            </View>
          )}

          {!isIdle && status === "loading" && (
            <ActivityIndicator size="small" color={colors.accent} style={styles.loader} />
          )}

          {!isIdle && (status === "success" || status === "error") && (
            <FlatList
              data={applyFilter(results)}
              keyboardShouldPersistTaps="handled"
              keyExtractor={(item) => `${item.kind}:${item.id}`}
              style={styles.listContainer}
              renderItem={({ item }) => (
                <ResultRow
                  item={item}
                  onPress={() => handleSelect(item)}
                  isFavorite={isFavorite(item)}
                  onToggleFavorite={() => toggleFavorite(item)}
                  colors={colors}
                />
              )}
              ListEmptyComponent={
                <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                  {activeFilter ? "No results match this filter" : "No results found"}
                </Text>
              }
            />
          )}
        </>
      )}
    </View>
  );
}

function ResultRow({
  item,
  onPress,
  isFavorite,
  onToggleFavorite,
  colors,
}: {
  item: SearchResult;
  onPress: () => void;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  colors: ReturnType<typeof useTheme>["colors"];
}) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.resultRow,
        { borderBottomColor: colors.borderSubtle },
        pressed && styles.resultRowPressed,
      ]}
      onPress={onPress}
    >
      <View style={styles.resultRowContent}>
        <Text style={[styles.resultName, { color: colors.text }]}>{item.name}</Text>
        <Text style={[styles.resultMeta, { color: colors.textSecondary }]}>
          {item.buildingName} · {item.floorName}
        </Text>
      </View>
      <Pressable hitSlop={8} onPress={onToggleFavorite}>
        <IconSymbol
          name={isFavorite ? "star.fill" : "star"}
          size={20}
          color={isFavorite ? "#FFD000" : colors.textMuted}
        />
      </Pressable>
    </Pressable>
  );
}

const AUTO_CLOSE_MS = 5000;

function SwipeableResultRow({
  item,
  onPress,
  onDelete,
  isFavorite,
  onToggleFavorite,
  colors,
}: {
  item: SearchResult;
  onPress: () => void;
  onDelete: () => void;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  colors: ReturnType<typeof useTheme>["colors"];
}) {
  const swipeRef = useRef<ComponentRef<typeof ReanimatedSwipeable>>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [actionsVisible, setActionsVisible] = useState(true);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  return (
    <ReanimatedSwipeable
      ref={swipeRef}
      renderRightActions={() => (
        <Pressable style={[styles.deleteAction, !actionsVisible && { opacity: 0 }]} onPress={onDelete}>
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
        if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null; }
        setActionsVisible(true);
      }}
    >
      <ResultRow
        item={item}
        onPress={onPress}
        isFavorite={isFavorite}
        onToggleFavorite={onToggleFavorite}
        colors={colors}
      />
    </ReanimatedSwipeable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingHorizontal: 16,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 16,
  },
  backButton: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 19,
    borderWidth: 1,
  },
  title: {
    flex: 1,
    fontSize: 22,
    fontWeight: "700",
  },
  searchBarContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.07,
    shadowRadius: 4,
    elevation: 2,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
  },
  scanButton: {
    padding: 4,
  },
  selectFromMapBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 10,
    backgroundColor: "#e0e7ff",
    alignSelf: "flex-start",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  selectFromMapText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1d4ed8",
  },
  tabRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 14,
  },
  tab: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 20,
  },
  tabActive: {
    backgroundColor: "#1cb89a",
  },
  tabFavorites: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: "#FFFBE6",
  },
  tabActiveFavorites: {
    backgroundColor: "#FFD000",
  },
  tabText: {
    fontSize: 14,
    fontWeight: "600",
  },
  tabTextActive: {
    color: "#ffffff",
  },
  tabTextFavorites: {
    color: "#FFD000",
  },
  tabTextActiveFavorites: {
    color: "#ffffff",
  },
  filterScroll: {
    marginTop: 12,
    flexGrow: 0,
  },
  filterRow: {
    gap: 8,
    paddingRight: 4,
  },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 20,
  },
  filterIcon: {
    width: 18,
    height: 18,
    resizeMode: "contain",
  },
  filterLabel: {
    fontSize: 13,
    fontWeight: "600",
  },
  loader: {
    marginTop: 24,
  },
  listContainer: {
    flex: 1,
    marginTop: 20,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  resultRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  resultRowPressed: {
    opacity: 0.5,
  },
  resultRowContent: {
    flex: 1,
  },
  resultName: {
    fontSize: 16,
    fontWeight: "600",
  },
  resultMeta: {
    fontSize: 13,
    marginTop: 2,
  },
  emptyText: {
    marginTop: 24,
    textAlign: "center",
    fontSize: 15,
  },
  hintText: {
    marginTop: 16,
    textAlign: "center",
    fontSize: 14,
  },
  recentsHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  clearAllText: {
    fontSize: 13,
    fontWeight: "600",
  },
  deleteAction: {
    backgroundColor: "#e53935",
    justifyContent: "center",
    alignItems: "center",
    width: 64,
    marginLeft: 8,
  },
});
