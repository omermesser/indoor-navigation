import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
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
import { useAuth } from "@/src/auth/auth-context";
import { useTheme } from "@/src/hooks/use-theme";
import { Logo } from "@/src/components/Logo";

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { signIn } = useAuth();
  const { colors } = useTheme();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [generalError, setGeneralError] = useState("");
  const [loading, setLoading] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const passwordRef = useRef<TextInput>(null);
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", () => setKeyboardVisible(true));
    const hide = Keyboard.addListener("keyboardDidHide", () => setKeyboardVisible(false));
    return () => { show.remove(); hide.remove(); };
  }, []);

  async function handleLogin() {
    setEmailError("");
    setPasswordError("");
    setGeneralError("");

    let hasError = false;
    if (!email.trim()) { setEmailError("Email is required."); hasError = true; }
    if (!password)     { setPasswordError("Password is required."); hasError = true; }
    if (hasError) return;

    setLoading(true);
    try {
      await signIn(email.trim(), password);
      router.replace("/maps");
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      setGeneralError(
        code === "INVALID_CREDENTIALS"
          ? "Invalid email or password. Please try again."
          : "Something went wrong. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  function inputWrapperStyle(focused: boolean, error: string) {
    return [
      styles.inputWrapper,
      { backgroundColor: colors.inputBg, borderColor: colors.inputBorder },
      focused && !error && { borderColor: colors.accent, backgroundColor: colors.accentBg },
      error ? { borderColor: colors.danger, backgroundColor: colors.dangerBg } : null,
    ];
  }

  function iconColor(focused: boolean, error: string) {
    if (error) return colors.danger;
    if (focused) return colors.accent;
    return colors.placeholder;
  }

  const loginDisabled = loading || (!email.trim() && !password);

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: colors.bg }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 },
        ]}
        scrollEnabled={keyboardVisible}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Brand */}
        <View style={styles.brand}>
          <View style={{ marginBottom: 16 }}>
            <Logo size={48} showWordmark={true} />
          </View>
          <Text style={[styles.appTagline, { color: colors.textMuted }]}>Find your way, anywhere inside.</Text>
        </View>

        {/* Form */}
        <View style={styles.form}>
          <Text style={[styles.formHeading, { color: colors.text }]}>Welcome back</Text>
          <Text style={[styles.formSubheading, { color: colors.textMuted }]}>Sign in to continue</Text>

          {/* Email */}
          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Email</Text>
            <View style={inputWrapperStyle(emailFocused, emailError)}>
              <Ionicons name="mail-outline" size={18} color={iconColor(emailFocused, emailError)} />
              <TextInput
                style={[styles.input, { color: colors.text }]}
                placeholder="Enter your email"
                placeholderTextColor={colors.placeholder}
                value={email}
                onChangeText={(v) => { setEmail(v); setGeneralError(""); }}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                textContentType="emailAddress"
                keyboardType="email-address"
                returnKeyType="next"
                onSubmitEditing={() => passwordRef.current?.focus()}
                onFocus={() => setEmailFocused(true)}
                onBlur={() => setEmailFocused(false)}
              />
            </View>
            <View style={styles.errorSlot}>
              {emailError ? <Text style={[styles.fieldError, { color: colors.danger }]}>{emailError}</Text> : null}
            </View>
          </View>

          {/* Password */}
          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Password</Text>
            <View style={inputWrapperStyle(passwordFocused, passwordError)}>
              <Ionicons name="lock-closed-outline" size={18} color={iconColor(passwordFocused, passwordError)} />
              <TextInput
                ref={passwordRef}
                style={[styles.input, { color: colors.text }]}
                placeholder="Enter your password"
                placeholderTextColor={colors.placeholder}
                value={password}
                onChangeText={(v) => { setPassword(v); setGeneralError(""); }}
                secureTextEntry={!passwordVisible}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="current-password"
                textContentType="password"
                returnKeyType="go"
                onSubmitEditing={handleLogin}
                onFocus={() => setPasswordFocused(true)}
                onBlur={() => setPasswordFocused(false)}
              />
              <Pressable onPress={() => setPasswordVisible((v) => !v)} hitSlop={8}>
                <Ionicons name={passwordVisible ? "eye-off-outline" : "eye-outline"} size={18} color={colors.placeholder} />
              </Pressable>
            </View>
            <View style={styles.errorSlot}>
              {passwordError ? <Text style={[styles.fieldError, { color: colors.danger }]}>{passwordError}</Text> : null}
            </View>
          </View>

          {/* General error banner */}
          {generalError ? (
            <View style={[styles.errorBanner, { backgroundColor: colors.dangerBg, borderColor: colors.dangerBorder }]}>
              <Ionicons name="alert-circle-outline" size={17} color={colors.danger} />
              <Text style={[styles.errorBannerText, { color: colors.danger }]}>{generalError}</Text>
            </View>
          ) : null}

          {/* Login button */}
          <Pressable
            style={[styles.loginButton, loginDisabled && styles.buttonDisabled]}
            onPress={handleLogin}
            disabled={loginDisabled}
          >
            {loading ? <ActivityIndicator size="small" color="#ffffff" /> : null}
            <Text style={styles.loginButtonText}>{loading ? "Signing in..." : "Login"}</Text>
          </Pressable>

          {/* Divider */}
          <View style={styles.divider}>
            <View style={[styles.dividerLine, { backgroundColor: colors.borderSubtle }]} />
            <Text style={[styles.dividerText, { color: colors.placeholder }]}>or</Text>
            <View style={[styles.dividerLine, { backgroundColor: colors.borderSubtle }]} />
          </View>

          {/* Create Account */}
          <Pressable
            style={[styles.createAccountButton, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}
            onPress={() => router.push("/sign-up")}
            disabled={loading}
          >
            <Text style={[styles.createAccountButtonText, { color: colors.accent }]}>Create an Account</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 28,
  },
  brand: {
    alignItems: "center",
    marginBottom: 40,
    marginTop: 8,
  },
  logoImage: {
    width: 240,
    height: 90,
    resizeMode: "contain",
    marginBottom: 8,
  },
  appTagline: {
    fontSize: 14,
    fontWeight: "400",
  },
  form: {
    flex: 1,
  },
  formHeading: {
    fontSize: 26,
    fontWeight: "700",
    marginBottom: 4,
    textAlign: "left",
  },
  formSubheading: {
    fontSize: 14,
    marginBottom: 28,
    textAlign: "left",
  },
  fieldGroup: {
    marginBottom: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 8,
    letterSpacing: 0.2,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 10,
  },
  input: {
    flex: 1,
    fontSize: 15,
    padding: 0,
  },
  errorSlot: {
    minHeight: 20,
    justifyContent: "center",
    paddingTop: 4,
    paddingLeft: 2,
  },
  fieldError: {
    fontSize: 12,
  },
  errorBanner: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 13,
    fontWeight: "500",
  },
  loginButton: {
    backgroundColor: "#1cb89a",
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
    marginTop: 4,
    shadowColor: "#1cb89a",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  buttonDisabled: {
    opacity: 0.5,
    shadowOpacity: 0,
    elevation: 0,
  },
  loginButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "700",
  },
  divider: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 20,
    gap: 12,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    fontSize: 13,
    fontWeight: "500",
  },
  createAccountButton: {
    borderWidth: 1.5,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  createAccountButtonText: {
    fontSize: 16,
    fontWeight: "700",
  },
});
