import { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import type { SearchResult } from "@indoor/map-types";

import { IconSymbol } from "@/components/ui/icon-symbol";
import { useSearch } from "@/src/hooks/use-search";
import { useRecentSearches } from "@/src/hooks/use-recent-searches";
import { useSelectedPlace } from "@/src/context/selected-place-context";

export default function SearchScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const { results, status } = useSearch(query);
  const { recents, addRecent } = useRecentSearches();

  const { setPlace } = useSelectedPlace();
  const [pendingResult, setPendingResult] = useState<SearchResult | null>(null);

  const isIdle = query.trim().length < 2;

  function handleSelect(item: SearchResult) {
    setPendingResult(item);
  }

  function handleFindInMap() {
    if (!pendingResult) return;
    addRecent(pendingResult);
    setPlace({
      id: pendingResult.id,
      kind: pendingResult.kind,
      floorId: pendingResult.floorId,
      nodeId: pendingResult.nodeId,
      name: pendingResult.name,
    });
    setPendingResult(null);
    router.back();
  }

  return (
    <View
      style={[
        styles.screen,
        { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 12 },
      ]}
    >
      <View style={styles.topRow}>
        <Text style={styles.title}>Search</Text>
        <Pressable hitSlop={8} onPress={() => router.back()}>
          <IconSymbol name="map" size={24} color="#174c8f" />
        </Pressable>
      </View>

      <View style={styles.searchBarContainer}>
        <IconSymbol name="magnifyingglass" size={18} color="#9aaec4" />
        <TextInput
          style={styles.searchInput}
          placeholder="Search"
          placeholderTextColor="#9aaec4"
          autoFocus
          value={query}
          onChangeText={setQuery}
        />
      </View>

      {query.trim().length === 1 && (
        <Text style={styles.hintText}>Type at least 2 characters to search</Text>
      )}

      {isIdle && recents.length > 0 && (
        <View style={styles.listContainer}>
          <Text style={styles.sectionLabel}>Recents</Text>
          <FlatList
            data={recents}
            keyExtractor={(item) => `recent:${item.kind}:${item.id}`}
            renderItem={({ item }) => (
              <ResultRow item={item} onPress={() => handleSelect(item)} />
            )}
          />
        </View>
      )}

      {!isIdle && status === "loading" && (
        <ActivityIndicator size="small" color="#174c8f" style={styles.loader} />
      )}

      {!isIdle && (status === "success" || status === "error") && (
        <FlatList
          data={results}
          keyExtractor={(item) => `${item.kind}:${item.id}`}
          style={styles.listContainer}
          renderItem={({ item }) => (
            <ResultRow item={item} onPress={() => handleSelect(item)} />
          )}
          ListEmptyComponent={
            <Text style={styles.emptyText}>No results found</Text>
          }
        />
      )}

      <Modal
        visible={pendingResult !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setPendingResult(null)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setPendingResult(null)}>
          <View style={styles.actionSheet}>
            <Text style={styles.actionSheetName}>{pendingResult?.name}</Text>
            <Text style={styles.actionSheetMeta}>
              {pendingResult?.buildingName} · {pendingResult?.floorName}
            </Text>
            <View style={styles.actionSheetDivider} />
            <Pressable style={styles.actionSheetItemDisabled} disabled>
              <Text style={styles.actionSheetItemTextDisabled}>Navigate</Text>
              <Text style={styles.actionSheetComingSoon}>coming soon</Text>
            </Pressable>
            <Pressable style={styles.actionSheetItem} onPress={handleFindInMap}>
              <Text style={styles.actionSheetItemText}>Find in Map</Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

function ResultRow({
  item,
  onPress,
}: {
  item: SearchResult;
  onPress: () => void;
}) {
  return (
    <Pressable style={({ pressed }) => [styles.resultRow, pressed && styles.resultRowPressed]} onPress={onPress}>
      <Text style={styles.resultName}>{item.name}</Text>
      <Text style={styles.resultMeta}>
        {item.buildingName} · {item.floorName}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#f7fafc",
    paddingHorizontal: 16,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: "#15273d",
  },
  searchBarContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#ffffff",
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
    color: "#15273d",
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
    color: "#9aaec4",
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  resultRow: {
    paddingVertical: 14,
    paddingHorizontal: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#e2e8f0",
  },
  resultRowPressed: {
    opacity: 0.5,
  },
  resultName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#15273d",
  },
  resultMeta: {
    fontSize: 13,
    color: "#6b7f96",
    marginTop: 2,
  },
  emptyText: {
    marginTop: 24,
    textAlign: "center",
    color: "#9aaec4",
    fontSize: 15,
  },
  hintText: {
    marginTop: 16,
    textAlign: "center",
    color: "#9aaec4",
    fontSize: 14,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    alignItems: "center",
  },
  actionSheet: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 20,
    minWidth: 260,
    gap: 4,
  },
  actionSheetName: {
    fontSize: 17,
    fontWeight: "700",
    color: "#15273d",
  },
  actionSheetMeta: {
    fontSize: 13,
    color: "#6b7f96",
    marginBottom: 4,
  },
  actionSheetDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: "#e2e8f0",
    marginVertical: 8,
  },
  actionSheetItem: {
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderRadius: 10,
    backgroundColor: "#174c8f",
    alignItems: "center",
    marginTop: 4,
  },
  actionSheetItemText: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 15,
  },
  actionSheetItemDisabled: {
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderRadius: 10,
    backgroundColor: "#f1f5f9",
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
  },
  actionSheetItemTextDisabled: {
    color: "#9aaec4",
    fontWeight: "700",
    fontSize: 15,
  },
  actionSheetComingSoon: {
    color: "#9aaec4",
    fontSize: 12,
  },
});
