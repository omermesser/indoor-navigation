import { useEffect, useRef, useState } from "react";
import {
  Animated,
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
<<<<<<< HEAD
import { registerUser } from "@/src/api/maps-client";
import { useAuth } from "@/src/context/auth-context";
=======
import { useAuth } from "@/src/auth/auth-context";
>>>>>>> 7f1b88024d23c0c1d832ecc7cfc3af957bc5c02c

function validateEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export default function SignUpScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
<<<<<<< HEAD
  const { login } = useAuth();
=======
  const { signUp } = useAuth();
>>>>>>> 7f1b88024d23c0c1d832ecc7cfc3af957bc5c02c

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmPasswordVisible, setConfirmPasswordVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  const [fullNameError, setFullNameError] = useState("");
  const [emailError, setEmailError] = useState("");
  const [confirmPasswordError, setConfirmPasswordError] = useState("");
  const [termsError, setTermsError] = useState("");
  const [generalError, setGeneralError] = useState("");

  const shakeAnims = useRef({
    minLength: new Animated.Value(0),
    hasUpper:  new Animated.Value(0),
    hasLower:  new Animated.Value(0),
    hasNumber: new Animated.Value(0),
  }).current;

  function shakeUnmetRules() {
    const unmet = (Object.keys(passwordRules) as (keyof typeof passwordRules)[])
      .filter((k) => !passwordRules[k]);
    Animated.parallel(
      unmet.map((k) =>
        Animated.sequence([
          Animated.timing(shakeAnims[k], { toValue:  7, duration: 50, useNativeDriver: true }),
          Animated.timing(shakeAnims[k], { toValue: -7, duration: 50, useNativeDriver: true }),
          Animated.timing(shakeAnims[k], { toValue:  5, duration: 50, useNativeDriver: true }),
          Animated.timing(shakeAnims[k], { toValue: -5, duration: 50, useNativeDriver: true }),
          Animated.timing(shakeAnims[k], { toValue:  0, duration: 50, useNativeDriver: true }),
        ])
      )
    ).start();
  }

  const [fullNameFocused, setFullNameFocused] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [confirmPasswordFocused, setConfirmPasswordFocused] = useState(false);

  const emailRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);
  const confirmPasswordRef = useRef<TextInput>(null);

  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", () => setKeyboardVisible(true));
    const hide = Keyboard.addListener("keyboardDidHide", () => setKeyboardVisible(false));
    return () => { show.remove(); hide.remove(); };
  }, []);

  const passwordRules = {
    minLength: password.length >= 6,
    hasUpper:  /[A-Z]/.test(password),
    hasLower:  /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
  };
  const passwordRulesMet = Object.values(passwordRules).every(Boolean);

  async function handleSignUp() {
    setFullNameError("");
    setEmailError("");
    setConfirmPasswordError("");
    setTermsError("");
    setGeneralError("");

    let hasError = false;

    if (!fullName.trim()) {
      setFullNameError("Full name is required.");
      hasError = true;
    }
    if (!email.trim()) {
      setEmailError("Email is required.");
      hasError = true;
    } else if (!validateEmail(email.trim())) {
      setEmailError("Please enter a valid email address.");
      hasError = true;
    }
    if (!passwordRulesMet) {
      shakeUnmetRules();
      hasError = true;
    }
    if (!confirmPassword) {
      setConfirmPasswordError("Please confirm your password.");
      hasError = true;
    } else if (password && confirmPassword !== password) {
      setConfirmPasswordError("Passwords do not match.");
      hasError = true;
    }
    if (!termsAccepted) {
      setTermsError("You must accept the Terms of Service and Privacy Policy.");
      hasError = true;
    }

    if (hasError) return;

    setLoading(true);
    try {
<<<<<<< HEAD
      const response = await registerUser({ fullName: fullName.trim(), email: email.trim(), password });
      login(response.user);
      router.replace("/(tabs)");
=======
      await signUp(fullName.trim(), email.trim(), password);
      router.replace("/maps");
>>>>>>> 7f1b88024d23c0c1d832ecc7cfc3af957bc5c02c
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === "EMAIL_ALREADY_EXISTS") {
        setEmailError("An account with this email already exists.");
      } else {
        setGeneralError("Something went wrong. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  function inputStyle(focused: boolean, error: string) {
    return [
      styles.inputWrapper,
      focused && !error ? styles.inputWrapperFocused : null,
      error ? styles.inputWrapperError : null,
    ];
  }

  function iconColor(focused: boolean, error: string) {
    if (error) return "#c0392b";
    if (focused) return "#1cb89a";
    return "#b0bec5";
  }

  const signUpDisabled =
    loading || (!fullName.trim() && !email.trim() && !password && !confirmPassword);

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 16 },
        ]}
        scrollEnabled={keyboardVisible}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Brand */}
        <View style={styles.brand}>
          <Image
            source={require("@/assets/images/official-icon.png")}
            style={styles.logoImage}
          />
          <Text style={styles.appTagline}>Start navigating indoors in a click.</Text>
        </View>

        {/* Full Name */}
        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Full Name</Text>
          <View style={inputStyle(fullNameFocused, fullNameError)}>
            <Ionicons name="person-outline" size={17} color={iconColor(fullNameFocused, fullNameError)} />
            <TextInput
              style={styles.input}
              placeholder="Enter your full name"
              placeholderTextColor="#b0bec5"
              value={fullName}
              onChangeText={setFullName}
              autoCapitalize="words"
              autoCorrect={false}
              autoComplete="name"
              textContentType="name"
              returnKeyType="next"
              onSubmitEditing={() => emailRef.current?.focus()}
              onFocus={() => setFullNameFocused(true)}
              onBlur={() => setFullNameFocused(false)}
            />
          </View>
          <View style={styles.errorSlot}>
            {fullNameError ? <Text style={styles.fieldError}>{fullNameError}</Text> : null}
          </View>
        </View>

        {/* Email */}
        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Email</Text>
          <View style={inputStyle(emailFocused, emailError)}>
            <Ionicons name="mail-outline" size={17} color={iconColor(emailFocused, emailError)} />
            <TextInput
              ref={emailRef}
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
          <View style={inputStyle(passwordFocused, "")}>
            <Ionicons name="lock-closed-outline" size={17} color={iconColor(passwordFocused, "")} />
            <TextInput
              ref={passwordRef}
              style={styles.input}
              placeholder="Create a password"
              placeholderTextColor="#b0bec5"
              value={password}
              onChangeText={(v) => { setPassword(v); setGeneralError(""); }}
              secureTextEntry={!passwordVisible}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="new-password"
              textContentType="newPassword"
              returnKeyType="next"
              onSubmitEditing={() => confirmPasswordRef.current?.focus()}
              onFocus={() => setPasswordFocused(true)}
              onBlur={() => setPasswordFocused(false)}
            />
            <Pressable onPress={() => setPasswordVisible((v) => !v)} hitSlop={8}>
              <Ionicons name={passwordVisible ? "eye-off-outline" : "eye-outline"} size={17} color="#b0bec5" />
            </Pressable>
          </View>
          <View style={styles.passwordRules}>
            {([
              { key: "minLength" as const, met: passwordRules.minLength, label: "At least 6 characters" },
              { key: "hasUpper"  as const, met: passwordRules.hasUpper,  label: "One uppercase letter"  },
              { key: "hasLower"  as const, met: passwordRules.hasLower,  label: "One lowercase letter"  },
              { key: "hasNumber" as const, met: passwordRules.hasNumber, label: "One number"            },
            ]).map(({ key, met, label }) => (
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
        </View>

        {/* Confirm Password */}
        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Confirm Password</Text>
          <View style={inputStyle(confirmPasswordFocused, confirmPasswordError)}>
            <Ionicons name="lock-closed-outline" size={17} color={iconColor(confirmPasswordFocused, confirmPasswordError)} />
            <TextInput
              ref={confirmPasswordRef}
              style={styles.input}
              placeholder="Repeat your password"
              placeholderTextColor="#b0bec5"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry={!confirmPasswordVisible}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="new-password"
              textContentType="newPassword"
              returnKeyType="go"
              onSubmitEditing={handleSignUp}
              onFocus={() => setConfirmPasswordFocused(true)}
              onBlur={() => setConfirmPasswordFocused(false)}
            />
            <Pressable onPress={() => setConfirmPasswordVisible((v) => !v)} hitSlop={8}>
              <Ionicons name={confirmPasswordVisible ? "eye-off-outline" : "eye-outline"} size={17} color="#b0bec5" />
            </Pressable>
          </View>
          <View style={styles.errorSlot}>
            {confirmPasswordError ? <Text style={styles.fieldError}>{confirmPasswordError}</Text> : null}
          </View>
        </View>

        {/* Terms & Privacy */}
        <Pressable
          style={styles.checkboxRow}
          onPress={() => { setTermsAccepted((v) => !v); setTermsError(""); }}
        >
          <View style={[styles.checkbox, termsAccepted && styles.checkboxChecked, termsError ? styles.checkboxError : null]}>
            {termsAccepted && <Ionicons name="checkmark" size={12} color="#ffffff" />}
          </View>
          <Text style={styles.checkboxLabel}>
            I agree to the <Text style={styles.checkboxLink}>Terms of Service</Text> and{" "}
            <Text style={styles.checkboxLink}>Privacy Policy</Text>
          </Text>
        </Pressable>
        <View style={styles.errorSlot}>
          {termsError ? <Text style={styles.fieldError}>{termsError}</Text> : null}
        </View>

        {/* General error banner */}
        {generalError ? (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle-outline" size={17} color="#c0392b" />
            <Text style={styles.errorBannerText}>{generalError}</Text>
          </View>
        ) : null}

        {/* Sign Up button */}
        <Pressable
          style={[styles.signUpButton, signUpDisabled && styles.buttonDisabled]}
          onPress={handleSignUp}
          disabled={signUpDisabled}
        >
          {loading ? <ActivityIndicator size="small" color="#ffffff" /> : null}
          <Text style={styles.signUpButtonText}>
            {loading ? "Creating account..." : "Create an Account"}
          </Text>
        </Pressable>

        {/* Already have an account */}
        <Pressable style={styles.signInButton} onPress={() => router.back()} disabled={loading}>
          <Text style={styles.signInButtonText}>
            Already have an account?{" "}
            <Text style={styles.signInButtonLink}>Sign in</Text>
          </Text>
        </Pressable>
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
    marginBottom: 20,
    marginTop: 4,
  },
  logoImage: {
    width: 220,
    height: 82,
    resizeMode: "contain",
    marginBottom: 8,
  },
  appTagline: {
    fontSize: 13,
    color: "#74b5a5",
    fontWeight: "400",
  },
  fieldGroup: {
    marginBottom: 4,
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: "#4a6080",
    marginBottom: 5,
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
  inputWrapperFocused: {
    borderColor: "#1cb89a",
    backgroundColor: "#f0f5ff",
  },
  inputWrapperError: {
    borderColor: "#c0392b",
    backgroundColor: "#fff5f5",
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: "#0a3d30",
    padding: 0,
  },
  errorSlot: {
    minHeight: 18,
    justifyContent: "center",
    paddingTop: 3,
    paddingLeft: 2,
  },
  fieldError: {
    fontSize: 11,
    color: "#c0392b",
  },
  passwordRules: {
    marginTop: 6,
    gap: 4,
    marginBottom: 14,
    paddingLeft: 10,
  },
  ruleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  ruleText: {
    fontSize: 11,
  },
  checkboxRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginTop: 6,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: "#c8d6e5",
    backgroundColor: "#f7fafc",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
    flexShrink: 0,
  },
  checkboxChecked: {
    backgroundColor: "#1cb89a",
    borderColor: "#1cb89a",
  },
  checkboxError: {
    borderColor: "#c0392b",
    backgroundColor: "#fff5f5",
  },
  checkboxLabel: {
    flex: 1,
    fontSize: 12,
    color: "#6b7f96",
    lineHeight: 18,
  },
  checkboxLink: {
    color: "#1cb89a",
    fontWeight: "600",
  },
  errorBanner: {
    backgroundColor: "#fff0f0",
    borderWidth: 1,
    borderColor: "#f5c6c6",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 12,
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
  signUpButton: {
    backgroundColor: "#1cb89a",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
    shadowColor: "#1cb89a",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
    marginBottom: 12,
  },
  buttonDisabled: {
    opacity: 0.5,
    shadowOpacity: 0,
    elevation: 0,
  },
  signUpButtonText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
  },
  signInButton: {
    alignItems: "center",
    paddingVertical: 6,
  },
  signInButtonText: {
    fontSize: 13,
    color: "#9aaec4",
  },
  signInButtonLink: {
    color: "#1cb89a",
    fontWeight: "700",
  },
});
