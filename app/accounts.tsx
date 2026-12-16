import { Body, Heading, Label } from "@/components/Text";
import { BottomSheet } from "@/components/BottomSheet";
import { Colors, Spacing } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { AccountBalance } from "@/data/types";
import { fetchAccountBalances, formatAccountName } from "@/lib/accounts";
import { supabase } from "@/lib/supabase";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { styles } from "@/styles/accounts.styles";

export default function AccountsScreen() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const insets = useSafeAreaInsets();

  const [accounts, setAccounts] = useState<AccountBalance[]>([]);
  const [loading, setLoading] = useState(true);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [editingAccount, setEditingAccount] = useState<AccountBalance | null>(
    null,
  );
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  const loadAccounts = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    setLoading(true);
    const data = await fetchAccountBalances(user.id, { includeArchived: true });
    setAccounts(data);
    setLoading(false);
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      loadAccounts();
    }, [loadAccounts]),
  );

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)");
    }
  };

  const openCreate = () => {
    setEditingAccount(null);
    setName("");
    setSheetVisible(true);
  };

  const openRename = (account: AccountBalance) => {
    setEditingAccount(account);
    setName(formatAccountName(account.name));
    setSheetVisible(true);
  };

  const closeSheet = () => {
    if (saving) return;
    setSheetVisible(false);
    setEditingAccount(null);
    setName("");
  };

  const handleSave = async () => {
    if (!user || saving) return;

    const trimmed = formatAccountName(name);

    if (!trimmed) {
      showToast("warning", "Please enter an account name");
      return;
    }

    setSaving(true);

    const { error } = editingAccount
      ? await supabase
          .from("bgtr_accounts")
          .update({ name: trimmed })
          .eq("id", editingAccount.id)
          .eq("user_id", user.id)
      : await supabase.from("bgtr_accounts").insert({
          user_id: user.id,
          name: trimmed,
          is_default: false,
        });

    if (error) {
      console.error("Error saving account:", error);
      setSaving(false);
      showToast("error", "Failed to save account");
      return;
    }

    setSaving(false);
    closeSheet();
    showToast(
      "success",
      editingAccount ? "Account renamed" : "Account created",
    );
    await loadAccounts();
  };

  const handleToggleArchive = async (account: AccountBalance) => {
    if (!user || account.is_default) return;

    const nextArchived = !account.is_archived;

    const { error } = await supabase
      .from("bgtr_accounts")
      .update({ is_archived: nextArchived })
      .eq("id", account.id)
      .eq("user_id", user.id);

    if (error) {
      console.error("Error archiving account:", error);
      showToast("error", "Failed to update account");
      return;
    }

    showToast(
      "success",
      nextArchived ? "Account archived" : "Account restored",
    );
    await loadAccounts();
  };

  const activeAccounts = accounts.filter((account) => !account.is_archived);
  const archivedAccounts = accounts.filter((account) => account.is_archived);

  const renderAccount = (account: AccountBalance) => (
    <View
      key={account.id}
      style={[
        styles.accountCard,
        account.is_archived && styles.accountCardArchived,
      ]}
    >
      <View style={styles.accountIcon}>
        <Ionicons
          name={account.is_default ? "star-outline" : "wallet-outline"}
          size={22}
          color={Colors.primary}
        />
      </View>

      <View style={styles.accountInfo}>
        <View style={styles.accountNameRow}>
          <Body size="md" weight="semibold" color={Colors.text.primary}>
            {formatAccountName(account.name)}
          </Body>
          {account.is_default && (
            <View style={styles.defaultBadge}>
              <Label weight="semibold" color={Colors.primary}>
                Default
              </Label>
            </View>
          )}
          {account.is_archived && (
            <View style={styles.archivedBadge}>
              <Label color={Colors.text.secondary}>Archived</Label>
            </View>
          )}
        </View>
        <Body
          size="sm"
          weight="semibold"
          color={account.balance < 0 ? Colors.status.danger : Colors.text.secondary}
        >
          MWK {account.balance.toLocaleString()}
        </Body>
      </View>

      <View style={styles.accountActions}>
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => openRename(account)}
          accessibilityLabel={`Rename ${formatAccountName(account.name)}`}
        >
          <Ionicons
            name="pencil-outline"
            size={18}
            color={Colors.text.secondary}
          />
        </TouchableOpacity>

        {!account.is_default && (
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => handleToggleArchive(account)}
            accessibilityLabel={
              account.is_archived
                ? `Restore ${formatAccountName(account.name)}`
                : `Archive ${formatAccountName(account.name)}`
            }
          >
            <Ionicons
              name={account.is_archived ? "arrow-undo-outline" : "archive-outline"}
              size={18}
              color={Colors.text.secondary}
            />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.headerRow}>
        <TouchableOpacity style={styles.backBtn} onPress={handleBack}>
          <Ionicons name="chevron-back" size={24} color={Colors.primary} />
        </TouchableOpacity>
        <Heading size="md" weight="semibold">
          Accounts
        </Heading>
        <View style={styles.headerSpacer} />
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Label color={Colors.text.secondary}>Loading accounts...</Label>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {activeAccounts.map(renderAccount)}

          {activeAccounts.length === 0 && archivedAccounts.length === 0 && (
            <View style={styles.emptyState}>
              <Label color={Colors.text.secondary}>
                No accounts yet. Create one to get started.
              </Label>
            </View>
          )}

          {archivedAccounts.length > 0 && (
            <>
              <Heading size="sm" weight="semibold" style={styles.sectionTitle}>
                Archived
              </Heading>
              {archivedAccounts.map(renderAccount)}
            </>
          )}

          <View style={{ height: Spacing["4xl"] }} />
        </ScrollView>
      )}

      <TouchableOpacity
        style={[styles.fab, { bottom: Spacing["4xl"] + insets.bottom }]}
        onPress={openCreate}
      >
        <Ionicons name="add" size={28} color={Colors.background} />
      </TouchableOpacity>

      <BottomSheet
        visible={sheetVisible}
        onClose={closeSheet}
        animationType="slide"
        overlayStyle={styles.modalOverlay}
        sheetStyle={styles.modalCard}
      >
        <View style={styles.modalHeader}>
          <Heading size="md" weight="semibold">
            {editingAccount ? "Rename account" : "New account"}
          </Heading>
          <TouchableOpacity onPress={closeSheet} disabled={saving}>
            <Ionicons name="close" size={24} color={Colors.text.primary} />
          </TouchableOpacity>
        </View>

        <Label
          weight="semibold"
          color={Colors.text.primary}
          style={styles.modalFieldLabel}
        >
          Account name
        </Label>
        <TextInput
          style={styles.modalInput}
          placeholder="e.g. Savings, Business"
          placeholderTextColor={Colors.text.light}
          value={name}
          onChangeText={setName}
          autoFocus
          editable={!saving}
        />

        <TouchableOpacity
          style={[styles.modalSaveBtn, saving && { opacity: 0.7 }]}
          onPress={handleSave}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color={Colors.text.inverse} />
          ) : (
            <Body size="md" weight="semibold" color={Colors.text.inverse}>
              {editingAccount ? "Save name" : "Create account"}
            </Body>
          )}
        </TouchableOpacity>
      </BottomSheet>
    </SafeAreaView>
  );
}
