import { Body, Label } from "@/components/Text";
import { Colors } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
// ============================================
import { supabase } from "@/lib/supabase";
import { hashPin } from "@/security/hash";
// ===========================================
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";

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
        .ilike("username", username.trim());

      if (lookupError || !data || data.length === 0) {
        setError("Invalid username or passkey.");
        return;
      }

      // Usernames are not guaranteed unique, and older rows may store a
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
        setError(
          foundDeactivated
            ? "This account has been deactivated."
            : "Invalid username or passkey.",
        );
        return;
      }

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
