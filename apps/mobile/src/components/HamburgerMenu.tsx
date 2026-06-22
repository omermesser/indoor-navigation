import { useRef, useState } from "react";
import {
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
import { useTheme } from "@/src/hooks/use-theme";

export function HamburgerMenu() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const [menuVisible, setMenuVisible] = useState(false);
  const menuAnim = useRef(new Animated.Value(0)).current;
  const { colors } = useTheme();

  const openMenu = () => {
    setMenuVisible(true);
    Animated.spring(menuAnim, { toValue: 1, useNativeDriver: true }).start();
  };

  const closeMenu = () => {
    Animated.timing(menuAnim, { toValue: 0, duration: 200, useNativeDriver: true }).start(() =>
      setMenuVisible(false),
    );
  };

  const go = (path: string) => {
    closeMenu();
    setTimeout(() => router.navigate(path as never), 220);
  };

  return (
    <>
      <Pressable
        style={[styles.triggerButton, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}
        onPress={openMenu}
        accessibilityLabel="Menu"
      >
        <IconSymbol name="line.3.horizontal" size={20} color={colors.accent} />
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
              { backgroundColor: colors.surface, borderLeftColor: colors.border },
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

            <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />

            <Pressable style={styles.item} onPress={() => go("/search")}>
              <IconSymbol name="magnifyingglass" size={22} color={colors.text} />
              <Text style={[styles.itemText, { color: colors.text }]}>Search</Text>
            </Pressable>

            <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />

            <Pressable style={styles.item} onPress={() => go("/(tabs)")}>
              <IconSymbol name="map" size={22} color={colors.text} />
              <Text style={[styles.itemText, { color: colors.text }]}>Map</Text>
            </Pressable>

            <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />

            <Pressable style={styles.item} onPress={() => go("/maps")}>
              <IconSymbol name="building.2" size={22} color={colors.text} />
              <Text style={[styles.itemText, { color: colors.text }]}>Switch Map</Text>
            </Pressable>

            <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />

            <Pressable style={styles.item} onPress={() => go("/settings")}>
              <IconSymbol name="gearshape" size={22} color={colors.text} />
              <Text style={[styles.itemText, { color: colors.text }]}>Settings</Text>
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
    borderRadius: 19,
    borderWidth: 1,
  },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    flexDirection: "row",
    justifyContent: "flex-end",
  },
  drawer: {
    width: "72%",
    borderLeftWidth: 1,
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
    marginHorizontal: 8,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 18,
    paddingHorizontal: 8,
  },
  itemText: {
    fontSize: 17,
    fontWeight: "600",
  },
});
