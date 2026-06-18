import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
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

const VALID_EMAIL = "user@test.com";
const VALID_PASSWORD = "password";

function validateEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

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
    if (!email.trim()) {
      setEmailError("Email is required.");
      hasError = true;
    } else if (!validateEmail(email.trim())) {
      setEmailError("Please enter a valid email address.");
      hasError = true;
    }
    if (!password) {
      setPasswordError("Password is required.");
      hasError = true;
    }
    if (hasError) return;

    setLoading(true);
    await new Promise((r) => setTimeout(r, 800));
    setLoading(false);

    if (email.trim() === VALID_EMAIL && password === VALID_PASSWORD) {
      router.replace("/(tabs)");
    } else {
      setGeneralError("Invalid email or password. Please try again.");
    }
  }

  const emailInputStyle = [
    styles.inputWrapper,
    emailFocused && !emailError && styles.inputWrapperFocused,
    emailError ? styles.inputWrapperError : null,
  ];

  const passwordInputStyle = [
    styles.inputWrapper,
    passwordFocused && !passwordError && styles.inputWrapperFocused,
    passwordError ? styles.inputWrapperError : null,
  ];

  const emailIconColor = emailError ? "#c0392b" : emailFocused ? "#174c8f" : "#b0bec5";
  const passwordIconColor = passwordError ? "#c0392b" : passwordFocused ? "#174c8f" : "#b0bec5";

  const loginDisabled = loading || (!email.trim() && !password);

  return (
    <KeyboardAvoidingView
      style={styles.root}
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
          <View style={styles.logoCircle}>
            <Ionicons name="navigate" size={32} color="#ffffff" />
          </View>
          <Text style={styles.appName}>Indoor Navigation</Text>
          <Text style={styles.appTagline}>Find your way, anywhere inside.</Text>
        </View>

        {/* Form */}
        <View style={styles.form}>
          <Text style={styles.formHeading}>Welcome back</Text>
          <Text style={styles.formSubheading}>Sign in to continue</Text>

          {/* Email */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Email</Text>
            <View style={emailInputStyle}>
              <Ionicons name="mail-outline" size={18} color={emailIconColor} />
              <TextInput
                style={styles.input}
                placeholder="Enter your email"
                placeholderTextColor="#b0bec5"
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
              {emailError ? <Text style={styles.fieldError}>{emailError}</Text> : null}
            </View>
          </View>

          {/* Password */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Password</Text>
            <View style={passwordInputStyle}>
              <Ionicons name="lock-closed-outline" size={18} color={passwordIconColor} />
              <TextInput
                ref={passwordRef}
                style={styles.input}
                placeholder="Enter your password"
                placeholderTextColor="#b0bec5"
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
                <Ionicons
                  name={passwordVisible ? "eye-off-outline" : "eye-outline"}
                  size={18}
                  color="#b0bec5"
                />
              </Pressable>
            </View>
            <View style={styles.errorSlot}>
              {passwordError ? <Text style={styles.fieldError}>{passwordError}</Text> : null}
            </View>
          </View>

          {/* General error banner */}
          {generalError ? (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle-outline" size={17} color="#c0392b" />
              <Text style={styles.errorBannerText}>{generalError}</Text>
            </View>
          ) : null}

          {/* Login button */}
          <Pressable
            style={[styles.loginButton, loginDisabled && styles.buttonDisabled]}
            onPress={handleLogin}
            disabled={loginDisabled}
          >
            {loading ? <ActivityIndicator size="small" color="#ffffff" /> : null}
            <Text style={styles.loginButtonText}>
              {loading ? "Signing in..." : "Login"}
            </Text>
          </Pressable>

          {/* Divider */}
          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>or</Text>
            <View style={styles.dividerLine} />
          </View>

          {/* Create Account */}
          <Pressable
            style={styles.createAccountButton}
            onPress={() => router.push("/sign-up")}
            disabled={loading}
          >
            <Text style={styles.createAccountButtonText}>Create an Account</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#ffffff",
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
  logoCircle: {
    width: 72,
    height: 72,
    borderRadius: 22,
    backgroundColor: "#174c8f",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    shadowColor: "#174c8f",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 8,
  },
  appName: {
    fontSize: 24,
    fontWeight: "800",
    color: "#15273d",
    letterSpacing: -0.3,
    marginBottom: 4,
  },
  appTagline: {
    fontSize: 14,
    color: "#9aaec4",
    fontWeight: "400",
  },
  form: {
    flex: 1,
  },
  formHeading: {
    fontSize: 26,
    fontWeight: "700",
    color: "#15273d",
    marginBottom: 4,
  },
  formSubheading: {
    fontSize: 14,
    color: "#9aaec4",
    marginBottom: 28,
  },
  fieldGroup: {
    marginBottom: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: "#4a6080",
    marginBottom: 8,
    letterSpacing: 0.2,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f7fafc",
    borderWidth: 1.5,
    borderColor: "#e8eef4",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 10,
  },
  inputWrapperFocused: {
    borderColor: "#174c8f",
    backgroundColor: "#f0f5ff",
  },
  inputWrapperError: {
    borderColor: "#c0392b",
    backgroundColor: "#fff5f5",
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: "#15273d",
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
    color: "#c0392b",
  },
  errorBanner: {
    backgroundColor: "#fff0f0",
    borderWidth: 1,
    borderColor: "#f5c6c6",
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
    color: "#c0392b",
    fontWeight: "500",
  },
  loginButton: {
    backgroundColor: "#174c8f",
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
    marginTop: 4,
    shadowColor: "#174c8f",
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
    backgroundColor: "#e8eef4",
  },
  dividerText: {
    fontSize: 13,
    color: "#b0bec5",
    fontWeight: "500",
  },
  createAccountButton: {
    borderWidth: 1.5,
    borderColor: "#e8eef4",
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f7fafc",
  },
  createAccountButtonText: {
    color: "#174c8f",
    fontSize: 16,
    fontWeight: "700",
  },
});
