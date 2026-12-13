import { Body, Heading, Label } from "@/components/Text";
import { Colors } from "@/constants/theme";
import { useToast } from "@/context/ToastContext";
import { clearLoginLock } from "@/lib/loginSecurity";
import {
  confirmPasskeyReset,
  requestPasskeyReset,
} from "@/lib/passkeyRecovery";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { forgotPasskeyStyles as styles } from "@/styles/forgot-passkey.styles";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const onlyDigits = (value: string, limit: number) =>
  value.replace(/\D/g, "").slice(0, limit);

export default function ForgotPasskeyScreen() {
  const params = useLocalSearchParams<{ email?: string; from?: string }>();
  const { showToast } = useToast();
  const fromProfile = params.from === "profile";

  const [email, setEmail] = useState(
    typeof params.email === "string" ? params.email : "",
  );
  const [code, setCode] = useState("");
  const [newPasskey, setNewPasskey] = useState("");
  const [confirmPasskey, setConfirmPasskey] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSendCode = async () => {
    const nextEmail = email.trim().toLowerCase();

    if (!EMAIL_PATTERN.test(nextEmail)) {
      setError("Enter a valid email address.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      await requestPasskeyReset(nextEmail);
      setEmail(nextEmail);
      setCode("");
      setNewPasskey("");
      setConfirmPasskey("");
      setCodeSent(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not send the reset code. Try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResetPasskey = async () => {
    if (code.length !== 6) {
      setError("Enter the 6-digit code.");
      return;
    }

    if (newPasskey.length !== 4) {
      setError("Enter a new 4-digit passkey.");
      return;
    }

    if (newPasskey !== confirmPasskey) {
      setError("The new passkeys do not match.");
      setConfirmPasskey("");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const user = await confirmPasskeyReset(
        email.trim().toLowerCase(),
        code,
        newPasskey,
      );

      await clearLoginLock();

      if (fromProfile) {
        showToast("success", "Passkey reset successfully.");
        router.back();
        return;
      }

      router.replace({
        pathname: "/login",
        params: { email: user.email, reset: "1" },
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not reset your passkey. Try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    if (codeSent && !loading) {
      setCodeSent(false);
      setCode("");
      setNewPasskey("");
      setConfirmPasskey("");
      setError("");
      return;
    }

    router.back();
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={handleBack}
              disabled={loading}
            >
              <Ionicons
                name="chevron-back"
                size={22}
                color={Colors.primary}
              />
            </TouchableOpacity>
          </View>

          <View style={styles.titleSection}>
            <View style={styles.iconWrapper}>
              <Ionicons
                name={codeSent ? "mail-open-outline" : "key-outline"}
                size={30}
                color={Colors.primary}
              />
            </View>
            <Heading size="lg" weight="semibold" style={styles.title}>
              {codeSent ? "Check your email" : "Forgot passkey"}
            </Heading>
            <Body
              size="sm"
              color={Colors.text.secondary}
              style={styles.subtitle}
            >
              {codeSent
                ? "If that email is registered, a 6-digit code is on its way."
                : "Enter the email on your account and we will send a reset code."}
            </Body>
          </View>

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
              keyboardType="email-address"
              autoCorrect={false}
              editable={!codeSent && !loading}
            />

            {codeSent ? (
              <>
                <Label
                  weight="semibold"
                  color={Colors.text.primary}
                  style={styles.fieldLabel}
                >
                  Reset code
                </Label>
                <TextInput
                  style={[styles.input, styles.codeInput]}
                  value={code}
                  onChangeText={(value) => setCode(onlyDigits(value, 6))}
                  placeholder="000000"
                  placeholderTextColor={Colors.text.light}
                  keyboardType="number-pad"
                  inputMode="numeric"
                  maxLength={6}
                  editable={!loading}
                />

                <Label
                  weight="semibold"
                  color={Colors.text.primary}
                  style={styles.fieldLabel}
                >
                  New passkey
                </Label>
                <TextInput
                  style={styles.input}
                  value={newPasskey}
                  onChangeText={(value) =>
                    setNewPasskey(onlyDigits(value, 4))
                  }
                  placeholder="Enter 4-digit passkey"
                  placeholderTextColor={Colors.text.light}
                  secureTextEntry
                  keyboardType="number-pad"
                  inputMode="numeric"
                  maxLength={4}
                  editable={!loading}
                />

                <Label
                  weight="semibold"
                  color={Colors.text.primary}
                  style={styles.fieldLabel}
                >
                  Confirm new passkey
                </Label>
                <TextInput
                  style={styles.input}
                  value={confirmPasskey}
                  onChangeText={(value) =>
                    setConfirmPasskey(onlyDigits(value, 4))
                  }
                  placeholder="Confirm 4-digit passkey"
                  placeholderTextColor={Colors.text.light}
                  secureTextEntry
                  keyboardType="number-pad"
                  inputMode="numeric"
                  maxLength={4}
                  editable={!loading}
                />
              </>
            ) : null}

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
          </View>

          <View style={styles.footer}>
            <TouchableOpacity
              style={[styles.primaryButton, loading && { opacity: 0.6 }]}
              onPress={codeSent ? handleResetPasskey : handleSendCode}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color={Colors.text.inverse} />
              ) : (
                <Body
                  size="md"
                  weight="semibold"
                  color={Colors.text.inverse}
                >
                  {codeSent ? "Reset passkey" : "Send code"}
                </Body>
              )}
            </TouchableOpacity>

            {codeSent ? (
              <TouchableOpacity
                style={styles.linkButton}
                onPress={handleBack}
                disabled={loading}
              >
                <Body size="sm" color={Colors.accent} weight="semibold">
                  Use a different email
                </Body>
              </TouchableOpacity>
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
