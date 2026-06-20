import { useRef, useState } from "react";
import {
  Alert,
  Animated,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { IconSymbol } from "@/components/ui/icon-symbol";

export function HamburgerMenu() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const [menuVisible, setMenuVisible] = useState(false);
  const menuAnim = useRef(new Animated.Value(0)).current;

  const openMenu = () => {
    setMenuVisible(true);
    Animated.spring(menuAnim, { toValue: 1, useNativeDriver: true }).start();
  };

  const closeMenu = () => {
    Animated.timing(menuAnim, { toValue: 0, duration: 200, useNativeDriver: true }).start(() =>
      setMenuVisible(false),
    );
  };

  return (
    <>
      <Pressable style={styles.triggerButton} onPress={openMenu}>
        <IconSymbol name="line.3.horizontal" size={22} color="#0a3d30" />
      </Pressable>

      <Modal
        visible={menuVisible}
        transparent
        animationType="none"
        onRequestClose={closeMenu}
      >
        <Pressable style={styles.backdrop} onPress={closeMenu}>
          <Animated.View
            style={[
              styles.drawer,
              {
                transform: [
                  {
                    translateX: menuAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [width * 0.72, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            <View style={styles.logoSection}>
              <Image
                source={require("@/assets/images/official-icon.png")}
                style={styles.logoImage}
              />
            </View>

            <View style={styles.divider} />

            <Pressable
              style={styles.item}
              onPress={() => {
                closeMenu();
                setTimeout(() => router.push("/search"), 220);
              }}
            >
              <IconSymbol name="magnifyingglass" size={22} color="#0a3d30" />
              <Text style={styles.itemText}>Search</Text>
            </Pressable>

            <View style={styles.divider} />

            <Pressable
              style={styles.item}
              onPress={() => {
                closeMenu();
                setTimeout(() => router.push("/(tabs)/"), 220);
              }}
            >
              <IconSymbol name="map" size={22} color="#0a3d30" />
              <Text style={styles.itemText}>Map</Text>
            </Pressable>

            <View style={styles.divider} />

            <Pressable
              style={[styles.item, styles.itemDisabled]}
              onPress={() =>
                Alert.alert("Coming Soon", "Settings will be available in a future update.")
              }
            >
              <IconSymbol name="gearshape" size={22} color="#94a3b8" />
              <Text style={[styles.itemText, styles.itemTextDisabled]}>Settings</Text>
            </Pressable>
          </Animated.View>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  triggerButton: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
  },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.35)",
    flexDirection: "row",
    justifyContent: "flex-end",
  },
  drawer: {
    width: "72%",
    backgroundColor: "#ffffff",
    borderLeftWidth: 1,
    borderLeftColor: "#e2e8e0",
    paddingTop: 56,
    paddingHorizontal: 16,
  },
  logoSection: {
    paddingVertical: 20,
    alignItems: "center",
  },
  logoImage: {
    width: 190,
    height: 64,
    resizeMode: "contain",
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: "#d1e8d9",
    marginHorizontal: 8,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 16,
    paddingHorizontal: 8,
  },
  itemDisabled: {
    opacity: 0.45,
  },
  itemText: {
    fontSize: 17,
    fontWeight: "600",
    color: "#0a3d30",
  },
  itemTextDisabled: {
    color: "#64748b",
  },
});
