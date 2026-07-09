import { Body, Label } from "@/components/Text";
import { BorderRadius, Colors, Spacing } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
// ============================================
import { supabase } from "@/lib/supabase";
import { generateSalt, hashPin } from "@/security/hash";
// ============================================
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

export default function PINSetupScreen() {
  const { signIn } = useAuth();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [passkey, setPasskey] = useState("");
  const [confirmedPasskey, setConfirmedPasskey] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const saveProfileToDatabase = async (finalPasskey: string) => {
    if (!username.trim() || !email.trim()) {
      setError("Please fill in your username and email.");
      return;
    }

    const emailPattern = /\S+@\S+\.\S+/;
    if (!emailPattern.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }

    setLoading(true);
    setError("");

    const salt = await generateSalt();
    const hashedPasskey = await hashPin(finalPasskey, salt);

    const { data, error: insertError } = await supabase
      .from("bgtr_users")
      .insert([
        {
          username: username.trim().toLowerCase(),
          email: email.trim().toLowerCase(),
          passkey: hashedPasskey,
          salt: salt,
          role: "ordinary_user",
        },
      ])
      .select("*")
      .single();

    if (insertError || !data) {
      console.error("Error saving profile to database:", insertError);
      setError("Failed to save your details. Please try again.");
      setLoading(false);
      return;
    }

    await signIn({
      id: data.id,
      username: data.username,
      email: data.email,
    });

    setLoading(false);
    router.replace("/(tabs)");
  };

  const handleNumericInputChange = (
    value: string,
    setter: (value: string) => void,
  ) => {
    const sanitizedValue = value.replace(/\D/g, "").slice(0, 4);
    setter(sanitizedValue);
  };

  const handleCreateAccount = () => {
    setError("");

    if (!username.trim() || !email.trim()) {
      setError("Please complete your username and email first.");
      return;
    }

    if (passkey.length !== 4) {
      setError("Please enter a 4-digit passkey.");
      return;
    }

    if (confirmedPasskey.length !== 4) {
      setError("Please confirm your 4-digit passkey.");
      return;
    }

    if (passkey !== confirmedPasskey) {
      setError("Passkeys do not match. Please try again.");
      setPasskey("");
      setConfirmedPasskey("");
      return;
    }

    void saveProfileToDatabase(passkey);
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
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => router.back()}
              disabled={loading}
            >
              <Ionicons
                name="chevron-back-outline"
                size={24}
                color={Colors.accent}
              />
            </TouchableOpacity>
            <Ionicons
              name="person-circle-outline"
              size={44}
              color={Colors.accent}
              style={styles.lockIcon}
            />
            <Label
              weight="light"
              color={Colors.text.secondary}
              style={styles.subtitle}
            >
              Create your account
            </Label>
          </View>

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
              placeholder="Username"
              placeholderTextColor={Colors.text.light}
              autoCapitalize="none"
              autoCorrect={false}
            />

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
              keyboardType="email-address"
              autoCorrect={false}
            />
          </View>

          <View style={styles.pinSection}>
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
              onChangeText={(value) =>
                handleNumericInputChange(value, setPasskey)
              }
              placeholder="Enter 4-digit passkey"
              placeholderTextColor={Colors.text.light}
              secureTextEntry
              keyboardType="number-pad"
              inputMode="numeric"
              maxLength={4}
            />

            <Label
              weight="semibold"
              color={Colors.text.primary}
              style={styles.fieldLabel}
            >
              Confirm passkey
            </Label>
            <TextInput
              style={styles.input}
              value={confirmedPasskey}
              onChangeText={(value) =>
                handleNumericInputChange(value, setConfirmedPasskey)
              }
              placeholder="Confirm 4-digit passkey"
              placeholderTextColor={Colors.text.light}
              secureTextEntry
              keyboardType="number-pad"
              inputMode="numeric"
              maxLength={4}
            />
          </View>

          <Body
            size="sm"
            color={Colors.text.secondary}
            style={styles.helperText}
          >
            Enter and confirm your 4-digit passkey to create your account.
          </Body>

          {error ? (
            <View style={styles.errorContainer}>
              <Ionicons
                name="alert-circle-outline"
                size={16}
                color={Colors.status.danger}
              />
              <Body
                size="sm"
                color={Colors.status.danger}
                style={styles.errorText}
              >
                {error}
              </Body>
            </View>
          ) : null}

          <View style={styles.footer}>
            <TouchableOpacity
              style={styles.createButton}
              onPress={handleCreateAccount}
              disabled={loading}
            >
              <Body size="md" weight="semibold" color={Colors.text.inverse}>
                {loading ? "Creating..." : "Create account"}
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
    marginTop: 60,
  },
  backButton: {
    position: "absolute",
    left: Spacing.lg,
    top: 0,
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: Colors.surface,
  },
  lockIcon: {
    marginBottom: Spacing.lg,
  },
  subtitle: {
    fontSize: 16,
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
  helperText: {
    textAlign: "center",
    marginBottom: Spacing.md,
    paddingHorizontal: Spacing["2xl"],
  },
  pinSection: {
    paddingHorizontal: Spacing["2xl"],
    marginBottom: Spacing.lg,
    marginTop: -25,
  },
  errorContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    backgroundColor: Colors.status.danger + "10",
    marginHorizontal: Spacing["2xl"],
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.lg,
  },
  errorText: {
    flex: 1,
  },
  footer: {
    paddingHorizontal: Spacing["2xl"],
    paddingVertical: Spacing.xl,
    alignItems: "center",
    marginBottom: 20,
  },
  createButton: {
    width: "100%",
    backgroundColor: Colors.accent,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: "center",
  },
});
