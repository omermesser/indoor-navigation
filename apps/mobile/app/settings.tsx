import { forwardRef, useRef, useState } from "react";
import {
  Animated,
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import { changePassword } from "@/src/api/maps-client";
import { useAuth } from "@/src/auth/auth-context";
import { usePreferences, type MobilityMode, type AppTheme } from "@/src/hooks/use-preferences";
import { HamburgerMenu } from "@/src/components/HamburgerMenu";

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, signOut } = useAuth();
  const { prefs, update } = usePreferences();

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 32 },
      ]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <Ionicons name="chevron-back" size={24} color="#0a3d30" />
          </Pressable>
          <Text style={styles.title}>Settings</Text>
        </View>
        <HamburgerMenu />
      </View>

      {/* Change Password — collapsible */}
      <CollapsiblePasswordCard userId={user?.id} />

      {/* Accessibility */}
      <SectionCard title="Accessibility">
        <Text style={styles.sectionDesc}>Route preference for staircases and elevators</Text>
        {(
          [
            { value: "none",             label: "No preference",    desc: "Default routing" },
            { value: "prefer_elevators", label: "Prefer elevators", desc: "Avoid stairs when possible" },
            { value: "elevators_only",   label: "Elevators only",   desc: "Never route via stairs" },
            { value: "prefer_stairs",    label: "Prefer stairs",    desc: "Avoid elevators when possible" },
          ] as { value: MobilityMode; label: string; desc: string }[]
        ).map((opt) => (
          <RadioRow
            key={opt.value}
            label={opt.label}
            desc={opt.desc}
            selected={prefs.mobilityMode === opt.value}
            onPress={() => update({ mobilityMode: opt.value })}
          />
        ))}
      </SectionCard>

      {/* Appearance */}
      <SectionCard title="Appearance">
        <Text style={styles.sectionDesc}>Choose the app color scheme</Text>
        {(
          [
            { value: "system", label: "Match device", desc: "Follows your system setting" },
            { value: "light",  label: "Light",        desc: "Always use light mode" },
            { value: "dark",   label: "Dark",         desc: "Always use dark mode" },
          ] as { value: AppTheme; label: string; desc: string }[]
        ).map((opt) => (
          <RadioRow
            key={opt.value}
            label={opt.label}
            desc={opt.desc}
            selected={prefs.theme === opt.value}
            onPress={() => update({ theme: opt.value })}
          />
        ))}
      </SectionCard>

      {/* Search */}
      <SectionCard title="Search">
        <Text style={styles.sectionDesc}>Recent searches visibility</Text>
        {(
          [
            { value: false, label: "Current building only", desc: "Only show recents from the active map" },
            { value: true,  label: "All buildings",         desc: "Show recents from all buildings" },
          ] as { value: boolean; label: string; desc: string }[]
        ).map((opt) => (
          <RadioRow
            key={String(opt.value)}
            label={opt.label}
            desc={opt.desc}
            selected={prefs.showOtherBuildingRecents === opt.value}
            onPress={() => update({ showOtherBuildingRecents: opt.value })}
          />
        ))}
      </SectionCard>

      {/* Logout */}
      <Pressable
        style={({ pressed }) => [styles.logoutButton, pressed && styles.logoutButtonPressed]}
        onPress={async () => {
          await signOut();
          router.replace("/login");
        }}
      >
        <Ionicons name="log-out-outline" size={20} color="#c0392b" />
        <Text style={styles.logoutText}>Log Out</Text>
      </Pressable>
    </ScrollView>
  );
}

function CollapsiblePasswordCard({ userId }: { userId?: string }) {
  const [open, setOpen] = useState(false);
  const chevronAnim = useRef(new Animated.Value(0)).current;

  function toggle() {
    const toValue = open ? 0 : 1;
    Animated.timing(chevronAnim, { toValue, duration: 200, useNativeDriver: true }).start();
    setOpen((v) => !v);
  }

  const chevronRotation = chevronAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "180deg"],
  });

  return (
    <View style={styles.card}>
      <Pressable
        style={({ pressed }) => [styles.collapsibleHeader, pressed && { opacity: 0.7 }]}
        onPress={toggle}
      >
        <Text style={styles.cardTitle}>Change Password</Text>
        <Animated.View style={{ transform: [{ rotate: chevronRotation }] }}>
          <Ionicons name="chevron-down" size={20} color="#74b5a5" />
        </Animated.View>
      </Pressable>

      {open && <ChangePasswordForm userId={userId} />}
    </View>
  );
}

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{title}</Text>
      {children}
    </View>
  );
}

function RadioRow({
  label,
  desc,
  selected,
  onPress,
}: {
  label: string;
  desc: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={({ pressed }) => [styles.radioRow, pressed && styles.radioRowPressed]}
      onPress={onPress}
    >
      <View style={styles.radioInfo}>
        <Text style={styles.radioLabel}>{label}</Text>
        <Text style={styles.radioDesc}>{desc}</Text>
      </View>
      <View style={[styles.radioCircle, selected && styles.radioCircleSelected]}>
        {selected && <View style={styles.radioInner} />}
      </View>
    </Pressable>
  );
}

function ChangePasswordForm({ userId }: { userId?: string }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [currentVisible, setCurrentVisible] = useState(false);
  const [nextVisible, setNextVisible] = useState(false);
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const nextRef = useRef<TextInput>(null);
  const confirmRef = useRef<TextInput>(null);

  const passwordRules = {
    minLength: next.length >= 6,
    hasUpper:  /[A-Z]/.test(next),
    hasLower:  /[a-z]/.test(next),
    hasNumber: /[0-9]/.test(next),
  };
  const passwordRulesMet = Object.values(passwordRules).every(Boolean);

  const shakeAnims = useRef({
    minLength: new Animated.Value(0),
    hasUpper:  new Animated.Value(0),
    hasLower:  new Animated.Value(0),
    hasNumber: new Animated.Value(0),
  }).current;

  function shakeUnmetRules() {
    const unmet = (Object.keys(passwordRules) as (keyof typeof passwordRules)[]).filter(
      (k) => !passwordRules[k],
    );
    Animated.parallel(
      unmet.map((k) =>
        Animated.sequence([
          Animated.timing(shakeAnims[k], { toValue:  7, duration: 50, useNativeDriver: true }),
          Animated.timing(shakeAnims[k], { toValue: -7, duration: 50, useNativeDriver: true }),
          Animated.timing(shakeAnims[k], { toValue:  5, duration: 50, useNativeDriver: true }),
          Animated.timing(shakeAnims[k], { toValue: -5, duration: 50, useNativeDriver: true }),
          Animated.timing(shakeAnims[k], { toValue:  0, duration: 50, useNativeDriver: true }),
        ]),
      ),
    ).start();
  }

  async function handleSave() {
    setError("");
    setSuccess(false);

    if (!current) { setError("Current password is required."); return; }
    if (!passwordRulesMet) { shakeUnmetRules(); return; }
    if (next === current) { setError("New password must differ from current password."); return; }
    if (confirm !== next) { setError("Passwords do not match."); return; }
    if (!userId) { setError("You must be logged in to change your password."); return; }

    setLoading(true);
    try {
      await changePassword(userId, current, next);
      setSuccess(true);
      setCurrent("");
      setNext("");
      setConfirm("");
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === "INVALID_CREDENTIALS") {
        setError("Current password is incorrect.");
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.formContainer}>
      <PasswordField
        label="Current Password"
        value={current}
        visible={currentVisible}
        onToggleVisible={() => setCurrentVisible((v) => !v)}
        onChangeText={(v) => { setCurrent(v); setError(""); setSuccess(false); }}
        returnKeyType="next"
        onSubmitEditing={() => nextRef.current?.focus()}
        placeholder="Enter current password"
      />

      <PasswordField
        ref={nextRef}
        label="New Password"
        value={next}
        visible={nextVisible}
        onToggleVisible={() => setNextVisible((v) => !v)}
        onChangeText={(v) => { setNext(v); setError(""); setSuccess(false); }}
        returnKeyType="next"
        onSubmitEditing={() => confirmRef.current?.focus()}
        placeholder="Create a new password"
      />

      {/* Password rules */}
      <View style={styles.passwordRules}>
        {(
          [
            { key: "minLength" as const, met: passwordRules.minLength, label: "At least 6 characters" },
            { key: "hasUpper"  as const, met: passwordRules.hasUpper,  label: "One uppercase letter"  },
            { key: "hasLower"  as const, met: passwordRules.hasLower,  label: "One lowercase letter"  },
            { key: "hasNumber" as const, met: passwordRules.hasNumber, label: "One number"            },
          ]
        ).map(({ key, met, label }) => (
          <Animated.View
            key={key}
            style={[styles.ruleRow, { transform: [{ translateX: shakeAnims[key] }] }]}
          >
            <Ionicons
              name={met ? "checkmark-circle" : "close-circle"}
              size={14}
              color={met ? "#2ecc71" : "#e74c3c"}
            />
            <Text style={[styles.ruleText, { color: met ? "#2ecc71" : "#e74c3c" }]}>
              {label}
            </Text>
          </Animated.View>
        ))}
      </View>

      <PasswordField
        ref={confirmRef}
        label="Confirm New Password"
        value={confirm}
        visible={confirmVisible}
        onToggleVisible={() => setConfirmVisible((v) => !v)}
        onChangeText={(v) => { setConfirm(v); setError(""); setSuccess(false); }}
        returnKeyType="go"
        onSubmitEditing={handleSave}
        placeholder="Repeat new password"
      />

      {error ? (
        <View style={styles.errorBanner}>
          <Ionicons name="alert-circle-outline" size={16} color="#c0392b" />
          <Text style={styles.errorBannerText}>{error}</Text>
        </View>
      ) : null}

      {success ? (
        <View style={styles.successBanner}>
          <Ionicons name="checkmark-circle-outline" size={16} color="#1cb89a" />
          <Text style={styles.successBannerText}>Password changed successfully.</Text>
        </View>
      ) : null}

      <Pressable
        style={({ pressed }) => [
          styles.saveButton,
          (loading || (!current && !next && !confirm)) && styles.saveButtonDisabled,
          pressed && styles.saveButtonPressed,
        ]}
        onPress={handleSave}
        disabled={loading}
      >
        {loading ? <ActivityIndicator size="small" color="#ffffff" /> : null}
        <Text style={styles.saveButtonText}>{loading ? "Saving..." : "Save Password"}</Text>
      </Pressable>
    </View>
  );
}

const PasswordField = forwardRef<
  TextInput,
  {
    label: string;
    value: string;
    visible: boolean;
    onToggleVisible: () => void;
    onChangeText: (v: string) => void;
    returnKeyType: "next" | "go";
    onSubmitEditing: () => void;
    placeholder: string;
  }
>(function PasswordFieldInner(
  { label, value, visible, onToggleVisible, onChangeText, returnKeyType, onSubmitEditing, placeholder },
  ref,
) {
  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.inputWrapper}>
        <Ionicons name="lock-closed-outline" size={17} color="#b0bec5" />
        <TextInput
          ref={ref}
          style={styles.input}
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={!visible}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder={placeholder}
          placeholderTextColor="#b0bec5"
          returnKeyType={returnKeyType}
          onSubmitEditing={onSubmitEditing}
        />
        <Pressable onPress={onToggleVisible} hitSlop={8}>
          <Ionicons
            name={visible ? "eye-off-outline" : "eye-outline"}
            size={17}
            color="#b0bec5"
          />
        </Pressable>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#f2faf8",
  },
  content: {
    paddingHorizontal: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  backButton: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: "#0a3d30",
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  collapsibleHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#0a3d30",
  },
  formContainer: {
    marginTop: 16,
  },
  sectionDesc: {
    fontSize: 13,
    color: "#74b5a5",
    marginBottom: 12,
  },
  fieldGroup: {
    marginBottom: 12,
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: "#4a6080",
    marginBottom: 6,
    letterSpacing: 0.2,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f7fafc",
    borderWidth: 1.5,
    borderColor: "#e8eef4",
    borderRadius: 11,
    paddingHorizontal: 13,
    paddingVertical: 11,
    gap: 9,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: "#0a3d30",
    padding: 0,
  },
  passwordRules: {
    gap: 4,
    marginBottom: 14,
    paddingLeft: 4,
  },
  ruleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  ruleText: {
    fontSize: 11,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#fff0f0",
    borderWidth: 1,
    borderColor: "#f5c6c6",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 13,
    color: "#c0392b",
    fontWeight: "500",
  },
  successBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#f0faf7",
    borderWidth: 1,
    borderColor: "#b2e0d6",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  successBannerText: {
    flex: 1,
    fontSize: 13,
    color: "#1cb89a",
    fontWeight: "500",
  },
  saveButton: {
    backgroundColor: "#1cb89a",
    borderRadius: 11,
    paddingVertical: 13,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
    marginTop: 4,
  },
  saveButtonDisabled: {
    opacity: 0.5,
  },
  saveButtonPressed: {
    opacity: 0.8,
  },
  saveButtonText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
  },
  radioRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#e8eef4",
  },
  radioRowPressed: {
    opacity: 0.6,
  },
  radioInfo: {
    flex: 1,
  },
  radioLabel: {
    fontSize: 15,
    fontWeight: "600",
    color: "#0a3d30",
  },
  radioDesc: {
    fontSize: 12,
    color: "#74b5a5",
    marginTop: 2,
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#c8d6e5",
    alignItems: "center",
    justifyContent: "center",
  },
  radioCircleSelected: {
    borderColor: "#1cb89a",
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#1cb89a",
  },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 8,
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: "#f5c6c6",
    backgroundColor: "#fff0f0",
  },
  logoutButtonPressed: {
    opacity: 0.7,
  },
  logoutText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#c0392b",
  },
});
