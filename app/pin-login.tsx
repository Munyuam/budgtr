import { Body, Label } from "@/components/Text";
import { BorderRadius, Colors, Spacing } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
// ============================================
import { supabase } from "@/lib/supabase";
import { hashPin } from "@/security/hash";
// ===========================================
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";

import {
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export default function PINLoginScreen() {
  const { signIn } = useAuth();
  const [username, setUsername] = useState("");
  const [passkey, setPasskey] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!username.trim() || !passkey.trim()) {
      setError("Please enter your username and passkey.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const { data, error: lookupError } = await supabase
        .from("bgtr_users")
        .select("*")
        .ilike("username", username.trim())
        .single();

      if (lookupError || !data) {
        setError("Invalid username or passkey.");
        return;
      }

      const hashedPasskey = await hashPin(passkey, data.salt || "");

      if (hashedPasskey !== data.passkey) {
        setError("Invalid username or passkey.");
        return;
      }

      await signIn({
        id: data.id,
        username: data.username,
        email: data.email,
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
              <Ionicons name="lock-closed" size={36} color={Colors.accent} />
            </View>
          </View>

          {error ? (
            <View style={styles.errorContainer}>
              <Ionicons
                name="alert-circle-outline"
                size={14}
                color={Colors.status.danger}
              />
              <Body size="sm" color={Colors.status.danger}>
                {error}
              </Body>
            </View>
          ) : null}

          <View style={styles.formSection}>
            <Label
              weight="semibold"
              color={Colors.text.primary}
              style={styles.fieldLabel}
            >
              Username
            </Label>
            <TextInput
              style={styles.input}
              value={username}
              onChangeText={setUsername}
              placeholder="Enter your username"
              placeholderTextColor={Colors.text.light}
              autoCapitalize="none"
              autoCorrect={false}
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
            />
          </View>

          <View style={styles.footer}>
            <TouchableOpacity
              style={styles.loginButton}
              onPress={handleLogin}
              disabled={loading}
            >
              <Body size="md" weight="semibold" color={Colors.text.inverse}>
                {loading ? "Signing in..." : "Sign in"}
              </Body>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => router.push("/pin-setup")}>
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: Spacing["3xl"],
  },
  titleContainer: {
    alignItems: "center",
    marginBottom: Spacing["2xl"],
    marginTop: 100,
  },
  iconWrapper: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.accent + "15",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  subtitle: {
    fontSize: 16,
    marginBottom: Spacing.sm,
    textAlign: "center",
  },
  formSection: {
    paddingHorizontal: Spacing["2xl"],
    marginBottom: Spacing["2xl"],
  },
  fieldLabel: {
    marginBottom: Spacing.sm,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    marginBottom: Spacing.lg,
    color: Colors.text.primary,
    fontFamily: "Inter_400Regular",
  },
  errorContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.md,
    marginHorizontal: Spacing["2xl"],
  },
  footer: {
    paddingHorizontal: Spacing["2xl"],
    paddingVertical: Spacing.xl,
    alignItems: "center",
    gap: Spacing.md,
  },
  loginButton: {
    width: "100%",
    backgroundColor: Colors.accent,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: "center",
  },
});
