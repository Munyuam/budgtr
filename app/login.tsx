import { Body, Label } from "@/components/Text";
import { Colors } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
// ============================================
import { supabase } from "@/lib/supabase";
import {
  MAX_LOGIN_ATTEMPTS,
  clearLoginLock,
  formatLockoutTime,
  readLoginLock,
  recordLoginFailure,
} from "@/lib/loginSecurity";
import { hashPin } from "@/security/hash";
// ===========================================
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";

import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { pinLoginStyles as styles } from "@/styles/login.styles";

const escapeLike = (value: string) => value.replace(/[\\%_]/g, "\\$&");

export default function PINLoginScreen() {
  const { signIn } = useAuth();
  const params = useLocalSearchParams<{ email?: string; reset?: string }>();
  const resetSuccess = params.reset === "1";
  const [email, setEmail] = useState(
    typeof params.email === "string" ? params.email : "",
  );
  const [passkey, setPasskey] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockoutUntil, setLockoutUntil] = useState<number | null>(null);
  const [lockRemainingMs, setLockRemainingMs] = useState(0);

  useEffect(() => {
    if (typeof params.email === "string" && params.email) {
      setEmail(params.email);
    }
  }, [params.email]);

  useEffect(() => {
    let cancelled = false;

    const loadLockState = async () => {
      const lockState = await readLoginLock();
      if (cancelled) return;

      setFailedAttempts(lockState.failedAttempts);
      setLockoutUntil(lockState.lockoutUntil);
      setLockRemainingMs(lockState.remainingMs);
    };

    void loadLockState();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!lockoutUntil) return;

    const tick = () => {
      const remaining = Math.max(0, lockoutUntil - Date.now());
      setLockRemainingMs(remaining);

      if (remaining === 0) {
        setLockoutUntil(null);
        setFailedAttempts(0);
        setError("");
        void clearLoginLock();
      }
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [lockoutUntil]);

  const isLockedOut = lockoutUntil !== null && lockRemainingMs > 0;
  const displayError = isLockedOut
    ? `Too many attempts. Try again in ${formatLockoutTime(lockRemainingMs)}.`
    : error;

  const handleFailedAttempt = async (message: string) => {
    setPasskey("");

    const lockState = await recordLoginFailure(failedAttempts);
    setFailedAttempts(lockState.failedAttempts);
    setLockoutUntil(lockState.lockoutUntil);
    setLockRemainingMs(lockState.remainingMs);

    if (!lockState.lockoutUntil) {
      const remainingAttempts =
        MAX_LOGIN_ATTEMPTS - lockState.failedAttempts;
      setError(
        `${message} ${remainingAttempts} attempt${
          remainingAttempts === 1 ? "" : "s"
        } left.`,
      );
    }
  };

  const handleLogin = async () => {
    if (isLockedOut) return;

    if (!email.trim() || !passkey.trim()) {
      setError("Please enter your email and passkey.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const { data, error: lookupError } = await supabase
        .from("bgtr_users")
        .select("*")
        .ilike("email", escapeLike(email.trim().toLowerCase()));

      if (lookupError) {
        console.error("Error looking up user:", lookupError);
        setError("Something went wrong. Please try again.");
        return;
      }

      if (!data || data.length === 0) {
        await handleFailedAttempt("Invalid email or passkey.");
        return;
      }

      // Emails may not be unique on older rows, and older rows may store a
      // plaintext passkey (no salt). Try each matching row until one verifies.
      let matchedUser: any = null;
      let foundDeactivated = false;

      for (const candidate of data) {
        const isLegacyPlaintext = !candidate.salt;
        const passkeyMatches = isLegacyPlaintext
          ? candidate.passkey === passkey
          : (await hashPin(passkey, candidate.salt)) === candidate.passkey;

        if (!passkeyMatches) continue;

        if (candidate.status === "inactive") {
          foundDeactivated = true;
          continue;
        }

        matchedUser = candidate;
        break;
      }

      if (!matchedUser) {
        await handleFailedAttempt(
          foundDeactivated
            ? "This account has been deactivated."
            : "Invalid email or passkey.",
        );
        return;
      }

      await clearLoginLock();
      setFailedAttempts(0);
      setLockoutUntil(null);
      setLockRemainingMs(0);

      await signIn({
        id: matchedUser.id,
        username: matchedUser.username,
        email: matchedUser.email,
      });
      router.replace("/(tabs)");
    } catch (err) {
      console.error("Unexpected error during login:", err);
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 24}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.titleContainer}>
            <View style={styles.iconWrapper}>
              <Image 
                source={require('../assets/applogo.png')} 
                style={{ width: 40, height: 40 }} 
                resizeMode="contain" 
              />
            </View>
          </View>

          {resetSuccess ? (
            <View style={styles.successContainer}>
              <Ionicons
                name="checkmark-circle-outline"
                size={14}
                color={Colors.status.success}
              />
              <Body size="sm" color={Colors.status.success}>
                Passkey reset. Sign in with your email and new passkey.
              </Body>
            </View>
          ) : null}

          {displayError ? (
            <View style={styles.errorContainer}>
              <Ionicons
                name="alert-circle-outline"
                size={14}
                color={Colors.status.danger}
              />
              <Body size="sm" color={Colors.status.danger}>
                {displayError}
              </Body>
            </View>
          ) : null}

          <View style={styles.formSection}>
            <Label
              weight="semibold"
              color={Colors.text.primary}
              style={styles.fieldLabel}
            >
              Email
            </Label>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              placeholderTextColor={Colors.text.light}
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
              keyboardType="email-address"
              inputMode="email"
              autoCorrect={false}
              editable={!isLockedOut}
            />

            <Label
              weight="semibold"
              color={Colors.text.primary}
              style={styles.fieldLabel}
            >
              Passkey
            </Label>
            <TextInput
              style={styles.input}
              value={passkey}
              onChangeText={setPasskey}
              placeholder="Enter your passkey"
              placeholderTextColor={Colors.text.light}
              secureTextEntry
              autoCapitalize="none"
              inputMode="numeric"
              maxLength={4}
              keyboardType="number-pad"
              autoCorrect={false}
              editable={!isLockedOut}
            />

            <TouchableOpacity
              style={styles.forgotLink}
              onPress={() => router.push("/forgot-passkey")}
            >
              <Body size="sm" color={Colors.accent} weight="semibold">
                Forgot passkey?
              </Body>
            </TouchableOpacity>
          </View>

          <View style={styles.footer}>
            <TouchableOpacity
              style={[
                styles.loginButton,
                (loading || isLockedOut) && { opacity: 0.5 },
              ]}
              onPress={handleLogin}
              disabled={loading || isLockedOut}
            >
              <Body size="md" weight="semibold" color={Colors.text.inverse}>
                {loading ? "Signing in..." : isLockedOut ? "Locked" : "Sign in"}
              </Body>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => router.push("/login-setup")}>
              <Body size="md" color={Colors.accent} weight="semibold">
                Create a new account
              </Body>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
