import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/src/auth/auth-context";

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, signOut } = useAuth();

  async function handleLogout() {
    await signOut();
    router.replace("/login");
  }

  const initial = (user?.fullName || user?.email || "?").trim().charAt(0).toUpperCase();

  return (
    <View style={[styles.root, { paddingTop: insets.top + 32 }]}>
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initial}</Text>
        </View>
        <Text style={styles.name}>{user?.fullName ?? "Account"}</Text>
        {user?.email ? <Text style={styles.email}>{user.email}</Text> : null}
      </View>

      <Pressable
        style={({ pressed }) => [styles.logoutButton, pressed && styles.logoutButtonPressed]}
        onPress={handleLogout}
      >
        <Ionicons name="log-out-outline" size={18} color="#c0392b" />
        <Text style={styles.logoutText}>Log out</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#ffffff",
    paddingHorizontal: 28,
  },
  header: {
    alignItems: "center",
    marginBottom: 40,
  },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: "#174c8f",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  avatarText: {
    color: "#ffffff",
    fontSize: 34,
    fontWeight: "700",
  },
  name: {
    fontSize: 22,
    fontWeight: "800",
    color: "#15273d",
    marginBottom: 4,
  },
  email: {
    fontSize: 14,
    color: "#9aaec4",
  },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1.5,
    borderColor: "#f1c7c2",
    backgroundColor: "#fff5f5",
    borderRadius: 12,
    paddingVertical: 15,
  },
  logoutButtonPressed: {
    opacity: 0.7,
  },
  logoutText: {
    color: "#c0392b",
    fontSize: 15,
    fontWeight: "700",
  },
});
