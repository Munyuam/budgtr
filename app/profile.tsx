import { Body, Heading, Label } from "@/components/Text";
import SuccessToast from "@/components/SuccessToast";
import { Colors, Spacing } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";
import { generateSalt, hashPin } from "@/security/hash";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { profileStyles as styles } from "@/styles/profile.styles";

interface Profile {
  id: string;
  username: string;
  email: string;
  role?: string | null;
  status?: string | null;
  created_at?: string | null;
}

const formatRole = (role?: string | null) => {
  if (!role) return "Ordinary user";
  return role.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());
};

const formatDate = (value?: string | null) => {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const onlyDigits = (value: string) => value.replace(/\D/g, "").slice(0, 4);

export default function ProfileScreen() {
  const { user, signOut, updateUser } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [successMessage, setSuccessMessage] = useState("");
  const successTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [editVisible, setEditVisible] = useState(false);
  const [editUsername, setEditUsername] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState("");

  const [passkeyVisible, setPasskeyVisible] = useState(false);
  const [currentPasskey, setCurrentPasskey] = useState("");
  const [newPasskey, setNewPasskey] = useState("");
  const [confirmPasskey, setConfirmPasskey] = useState("");
  const [passkeySaving, setPasskeySaving] = useState(false);
  const [passkeyError, setPasskeyError] = useState("");

  const [deleteVisible, setDeleteVisible] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const showSuccess = useCallback((message: string) => {
    if (successTimer.current) clearTimeout(successTimer.current);
    setSuccessMessage(message);
    successTimer.current = setTimeout(() => setSuccessMessage(""), 2800);
  }, []);

  useEffect(() => {
    return () => {
      if (successTimer.current) clearTimeout(successTimer.current);
    };
  }, []);

  const fetchProfile = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError("");

    const { data, error } = await supabase
      .from("bgtr_users")
      .select("id, username, email, role, status, created_at")
      .eq("id", user.id)
      .single();

    if (error) {
      console.error("Error fetching profile:", error);
      setLoadError("Could not load your profile details.");
    } else {
      setProfile(data as Profile);
    }

    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const username = profile?.username || user?.username || "User";
  const email = profile?.email || user?.email || "";
  const isActive = (profile?.status ?? "active") !== "inactive";
  const initial = username.trim().charAt(0).toUpperCase() || "U";

  const openEditDetails = () => {
    setEditUsername(username);
    setEditEmail(email);
    setEditError("");
    setEditVisible(true);
  };

  const handleSaveDetails = async () => {
    if (!user) return;

    const nextUsername = editUsername.trim();
    const nextEmail = editEmail.trim();

    setEditError("");

    if (!nextUsername) {
      setEditError("Username cannot be empty.");
      return;
    }

    if (!/\S+@\S+\.\S+/.test(nextEmail)) {
      setEditError("Please enter a valid email address.");
      return;
    }

    setEditSaving(true);

    if (nextUsername.toLowerCase() !== username.toLowerCase()) {
      const { data: existing, error: checkError } = await supabase
        .from("bgtr_users")
        .select("id")
        .ilike("username", nextUsername)
        .neq("id", user.id)
        .limit(1);

      if (checkError) {
        console.error("Error checking username:", checkError);
        setEditError("Could not verify the username. Please try again.");
        setEditSaving(false);
        return;
      }

      if (existing && existing.length > 0) {
        setEditError("That username is already taken.");
        setEditSaving(false);
        return;
      }
    }

    const { error } = await supabase
      .from("bgtr_users")
      .update({ username: nextUsername, email: nextEmail })
      .eq("id", user.id);

    if (error) {
      console.error("Error updating profile:", error);
      setEditError("Could not save your details. Please try again.");
      setEditSaving(false);
      return;
    }

    setProfile((prev) =>
      prev ? { ...prev, username: nextUsername, email: nextEmail } : prev,
    );
    await updateUser({ username: nextUsername, email: nextEmail });

    setEditSaving(false);
    setEditVisible(false);
    showSuccess("Profile details updated.");
  };

  const openChangePasskey = () => {
    setCurrentPasskey("");
    setNewPasskey("");
    setConfirmPasskey("");
    setPasskeyError("");
    setPasskeyVisible(true);
  };

  const handleChangePasskey = async () => {
    if (!user) return;

    setPasskeyError("");

    if (currentPasskey.length !== 4) {
      setPasskeyError("Enter your current 4-digit passkey.");
      return;
    }

    if (newPasskey.length !== 4) {
      setPasskeyError("Enter a new 4-digit passkey.");
      return;
    }

    if (newPasskey !== confirmPasskey) {
      setPasskeyError("The new passkeys do not match.");
      return;
    }

    if (newPasskey === currentPasskey) {
      setPasskeyError("Choose a passkey different from the current one.");
      return;
    }

    setPasskeySaving(true);

    const { data, error } = await supabase
      .from("bgtr_users")
      .select("passkey, salt")
      .eq("id", user.id)
      .single();

    if (error || !data) {
      console.error("Error fetching current passkey:", error);
      setPasskeyError("Could not verify your current passkey.");
      setPasskeySaving(false);
      return;
    }

    const currentMatches = !data.salt
      ? data.passkey === currentPasskey
      : (await hashPin(currentPasskey, data.salt)) === data.passkey;

    if (!currentMatches) {
      setPasskeyError("Your current passkey is incorrect.");
      setPasskeySaving(false);
      return;
    }

    const salt = await generateSalt();
    const hashedPasskey = await hashPin(newPasskey, salt);

    const { error: updateError } = await supabase
      .from("bgtr_users")
      .update({ passkey: hashedPasskey, salt })
      .eq("id", user.id);

    if (updateError) {
      console.error("Error changing passkey:", updateError);
      setPasskeyError("Could not change your passkey. Please try again.");
      setPasskeySaving(false);
      return;
    }

    setPasskeySaving(false);
    setPasskeyVisible(false);
    showSuccess("Passkey changed successfully.");
  };

  const handleSignOut = async () => {
    await signOut();
  };

  const handleDeleteProfile = async () => {
    if (!user) return;

    setDeleting(true);
    setDeleteError("");

    const { error } = await supabase
      .from("bgtr_users")
      .update({ status: "inactive" })
      .eq("id", user.id);

    if (error) {
      console.error("Error deactivating profile:", error);
      setDeleteError("Could not deactivate your account. Please try again.");
      setDeleting(false);
      return;
    }

    setDeleting(false);
    setDeleteVisible(false);
    await signOut();
  };

  const renderError = (message: string) =>
    message ? (
      <View style={styles.errorContainer}>
        <Ionicons
          name="alert-circle-outline"
          size={16}
          color={Colors.status.danger}
        />
        <Body size="sm" color={Colors.status.danger}>
          {message}
        </Body>
      </View>
    ) : null;

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="chevron-back" size={22} color={Colors.primary} />
        </TouchableOpacity>
        <Heading size="md" weight="semibold" style={styles.headerTitle}>
          Profile
        </Heading>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator color={Colors.primary} />
          <Label color={Colors.text.secondary}>Loading profile...</Label>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {renderError(loadError)}

          {/* Hero */}
          <View style={styles.heroCard}>
            <View style={styles.heroGlow} />
            <View style={styles.heroTopRow}>
              <View style={styles.heroAvatar}>
                <Heading size="lg" style={styles.heroAvatarText}>
                  {initial}
                </Heading>
              </View>
              <View style={styles.heroInfo}>
                <Heading
                  size="lg"
                  weight="semibold"
                  color={Colors.text.inverse}
                  style={styles.heroName}
                  numberOfLines={1}
                >
                  {username}
                </Heading>
                <Label
                  color="rgba(251,248,243,0.75)"
                  style={styles.heroEmail}
                  numberOfLines={1}
                >
                  {email || "No email on file"}
                </Label>
              </View>
              <TouchableOpacity
                style={styles.editButton}
                onPress={openEditDetails}
                accessibilityLabel="Edit profile details"
              >
                <Ionicons name="pencil" size={18} color={Colors.text.inverse} />
              </TouchableOpacity>
            </View>

            <View style={styles.heroDivider} />

            <View style={styles.heroChipsRow}>
              <View style={styles.heroChip}>
                <Ionicons
                  name="shield-checkmark-outline"
                  size={14}
                  color={Colors.text.inverse}
                />
                <Label color={Colors.text.inverse}>
                  {formatRole(profile?.role)}
                </Label>
              </View>
              <View
                style={[
                  styles.heroChip,
                  isActive ? styles.statusChip : styles.inactiveChip,
                ]}
              >
                <Ionicons
                  name={isActive ? "checkmark-circle" : "pause-circle"}
                  size={14}
                  color={Colors.text.inverse}
                />
                <Label color={Colors.text.inverse}>
                  {isActive ? "Active" : "Inactive"}
                </Label>
              </View>
            </View>
          </View>

          {/* Account details */}
          <Heading size="sm" weight="semibold" style={styles.sectionTitle}>
            Account details
          </Heading>
          <View style={styles.card}>
            <View style={styles.row}>
              <View style={styles.rowIcon}>
                <Ionicons
                  name="person-outline"
                  size={19}
                  color={Colors.primary}
                />
              </View>
              <Label color={Colors.text.secondary} style={{ flex: 1 }}>
                Username
              </Label>
              <Body size="md" weight="semibold" style={styles.rowValue}>
                {username}
              </Body>
            </View>
            <View style={styles.row}>
              <View style={styles.rowIcon}>
                <Ionicons
                  name="mail-outline"
                  size={19}
                  color={Colors.primary}
                />
              </View>
              <Label color={Colors.text.secondary} style={{ flex: 1 }}>
                Email
              </Label>
              <Body size="md" weight="semibold" style={styles.rowValue}>
                {email || "—"}
              </Body>
            </View>
            <View style={styles.row}>
              <View style={styles.rowIcon}>
                <Ionicons
                  name="calendar-outline"
                  size={19}
                  color={Colors.primary}
                />
              </View>
              <Label color={Colors.text.secondary} style={{ flex: 1 }}>
                Member since
              </Label>
              <Body size="md" weight="semibold" style={styles.rowValue}>
                {formatDate(profile?.created_at)}
              </Body>
            </View>
            <TouchableOpacity
              style={[styles.row, styles.rowLast]}
              onPress={openEditDetails}
              activeOpacity={0.7}
            >
              <View style={styles.rowIcon}>
                <Ionicons
                  name="create-outline"
                  size={19}
                  color={Colors.primary}
                />
              </View>
              <View style={styles.rowContent}>
                <Body size="md" weight="semibold">
                  Edit details
                </Body>
                <Label color={Colors.text.secondary}>
                  Update your username and email
                </Label>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={Colors.text.light}
              />
            </TouchableOpacity>
          </View>

          {/* Security */}
          <Heading size="sm" weight="semibold" style={styles.sectionTitle}>
            Security
          </Heading>
          <View style={styles.card}>
            <TouchableOpacity
              style={[styles.row, styles.rowLast]}
              onPress={openChangePasskey}
              activeOpacity={0.7}
            >
              <View style={styles.rowIcon}>
                <Ionicons
                  name="key-outline"
                  size={19}
                  color={Colors.primary}
                />
              </View>
              <View style={styles.rowContent}>
                <Body size="md" weight="semibold">
                  Change passkey
                </Body>
                <Label color={Colors.text.secondary}>
                  Update your 4-digit login passkey
                </Label>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={Colors.text.light}
              />
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
            <Ionicons
              name="log-out-outline"
              size={20}
              color={Colors.text.primary}
            />
            <Body size="md" weight="semibold" color={Colors.text.primary}>
              Sign out
            </Body>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.dangerButton}
            onPress={() => {
              setDeleteError("");
              setDeleteVisible(true);
            }}
          >
            <Ionicons
              name="trash-outline"
              size={20}
              color={Colors.status.danger}
            />
            <Body size="md" weight="semibold" color={Colors.status.danger}>
              Deactivate account
            </Body>
          </TouchableOpacity>

          <View style={{ height: Spacing["2xl"] }} />
        </ScrollView>
      )}

      {successMessage ? <SuccessToast message={successMessage} /> : null}

      {/* Edit details modal */}
      <Modal
        visible={editVisible}
        transparent
        animationType="slide"
        onRequestClose={() => {
          if (!editSaving) setEditVisible(false);
        }}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <Pressable
            style={{ flex: 1 }}
            onPress={() => {
              if (!editSaving) setEditVisible(false);
            }}
          />
          <View style={styles.sheetCard}>
            <View style={styles.modalHeaderRow}>
              <Heading size="md" weight="semibold">
                Edit details
              </Heading>
              <TouchableOpacity
                onPress={() => setEditVisible(false)}
                disabled={editSaving}
              >
                <Ionicons
                  name="close"
                  size={22}
                  color={Colors.text.primary}
                />
              </TouchableOpacity>
            </View>

            <Label
              weight="semibold"
              color={Colors.text.primary}
              style={styles.fieldLabel}
            >
              Username
            </Label>
            <TextInput
              style={styles.input}
              value={editUsername}
              onChangeText={setEditUsername}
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
              value={editEmail}
              onChangeText={setEditEmail}
              placeholder="you@example.com"
              placeholderTextColor={Colors.text.light}
              autoCapitalize="none"
              keyboardType="email-address"
              autoCorrect={false}
            />

            {renderError(editError)}

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setEditVisible(false)}
                disabled={editSaving}
              >
                <Body size="md" weight="semibold" color={Colors.text.primary}>
                  Cancel
                </Body>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.saveButton]}
                onPress={handleSaveDetails}
                disabled={editSaving}
              >
                {editSaving ? (
                  <ActivityIndicator size="small" color={Colors.text.inverse} />
                ) : (
                  <Body
                    size="md"
                    weight="semibold"
                    color={Colors.text.inverse}
                  >
                    Save changes
                  </Body>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Change passkey modal */}
      <Modal
        visible={passkeyVisible}
        transparent
        animationType="slide"
        onRequestClose={() => {
          if (!passkeySaving) setPasskeyVisible(false);
        }}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <Pressable
            style={{ flex: 1 }}
            onPress={() => {
              if (!passkeySaving) setPasskeyVisible(false);
            }}
          />
          <View style={styles.sheetCard}>
            <View style={styles.modalHeaderRow}>
              <Heading size="md" weight="semibold">
                Change passkey
              </Heading>
              <TouchableOpacity
                onPress={() => setPasskeyVisible(false)}
                disabled={passkeySaving}
              >
                <Ionicons
                  name="close"
                  size={22}
                  color={Colors.text.primary}
                />
              </TouchableOpacity>
            </View>

            <Label
              weight="semibold"
              color={Colors.text.primary}
              style={styles.fieldLabel}
            >
              Current passkey
            </Label>
            <TextInput
              style={styles.input}
              value={currentPasskey}
              onChangeText={(value) => setCurrentPasskey(onlyDigits(value))}
              placeholder="Enter current passkey"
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
              New passkey
            </Label>
            <TextInput
              style={styles.input}
              value={newPasskey}
              onChangeText={(value) => setNewPasskey(onlyDigits(value))}
              placeholder="Enter new 4-digit passkey"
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
              Confirm new passkey
            </Label>
            <TextInput
              style={styles.input}
              value={confirmPasskey}
              onChangeText={(value) => setConfirmPasskey(onlyDigits(value))}
              placeholder="Confirm new passkey"
              placeholderTextColor={Colors.text.light}
              secureTextEntry
              keyboardType="number-pad"
              inputMode="numeric"
              maxLength={4}
            />

            {renderError(passkeyError)}

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setPasskeyVisible(false)}
                disabled={passkeySaving}
              >
                <Body size="md" weight="semibold" color={Colors.text.primary}>
                  Cancel
                </Body>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.saveButton]}
                onPress={handleChangePasskey}
                disabled={passkeySaving}
              >
                {passkeySaving ? (
                  <ActivityIndicator size="small" color={Colors.text.inverse} />
                ) : (
                  <Body
                    size="md"
                    weight="semibold"
                    color={Colors.text.inverse}
                  >
                    Update passkey
                  </Body>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Deactivate modal */}
      <Modal
        visible={deleteVisible}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!deleting) setDeleteVisible(false);
        }}
      >
        <View style={styles.centerOverlay}>
          <View style={styles.dialogCard}>
            <View style={styles.modalIconWrapper}>
              <Ionicons
                name="warning-outline"
                size={28}
                color={Colors.status.danger}
              />
            </View>
            <Heading size="md" weight="semibold" style={styles.modalTitle}>
              Deactivate account?
            </Heading>
            <Body
              size="sm"
              color={Colors.text.secondary}
              style={styles.modalMessage}
            >
              Your account will be marked inactive and you will be signed out.
              You will no longer be able to sign in with these details.
            </Body>

            {renderError(deleteError)}

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setDeleteVisible(false)}
                disabled={deleting}
              >
                <Body size="md" weight="semibold" color={Colors.text.primary}>
                  Cancel
                </Body>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.confirmButton]}
                onPress={handleDeleteProfile}
                disabled={deleting}
              >
                {deleting ? (
                  <ActivityIndicator size="small" color={Colors.text.inverse} />
                ) : (
                  <Body
                    size="md"
                    weight="semibold"
                    color={Colors.text.inverse}
                  >
                    Deactivate
                  </Body>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
