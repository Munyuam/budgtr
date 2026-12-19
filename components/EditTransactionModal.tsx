import { Body, Heading, Label } from "@/components/Text";
import { TransactionDateField } from "@/components/TransactionDateField";
import { Colors } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { Transaction, Account } from "@/data/types";
import {
  fetchAccounts,
  formatAccountName,
  pickDefaultAccount,
} from "@/lib/accounts";
import { resolveCategoryId } from "@/lib/categories";
import { autoFundBudgetsForIncome, deleteBudgetAllocationsForIncome } from "@/lib/allocations";
import { supabase } from "@/lib/supabase";
import { verifyPasskey } from "@/lib/verifyPasskey";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { editTransactionModalStyles as styles } from "@/styles/edit-transaction-modal.styles";

const MAX_PASSKEY_ATTEMPTS = 3;
const PASSKEY_LOCKOUT_MS = 25 * 60 * 1000;
const PASSKEY_LOCK_KEY = (userId: number) => `edit-passkey-lock:${userId}`;

type PasskeyLockState = {
  failedAttempts: number;
  lockoutUntil: number | null;
};

interface EditTransactionModalProps {
  visible: boolean;
  transaction: Transaction | null;
  onClose: () => void;
  onSaved: () => void;
}

export function EditTransactionModal({
  visible,
  transaction,
  onClose,
  onSaved,
}: EditTransactionModalProps) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [passkey, setPasskey] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState("");
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockoutUntil, setLockoutUntil] = useState<number | null>(null);
  const [lockRemainingMs, setLockRemainingMs] = useState(0);

  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [note, setNote] = useState("");
  const [transactionDate, setTransactionDate] = useState(new Date());
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(
    null,
  );
  const [accountDropdownOpen, setAccountDropdownOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savingsAllocated, setSavingsAllocated] = useState(0);
  const [investmentAllocated, setInvestmentAllocated] = useState(0);
  const [budgetAllocated, setBudgetAllocated] = useState(0);

  useEffect(() => {
    if (!visible || !transaction) return;

    setPasskey("");
    setUnlocked(false);
    setVerifying(false);
    setVerifyError("");
    setFailedAttempts(0);
    setLockoutUntil(null);
    setLockRemainingMs(0);
    setAmount(String(transaction.amount));
    setCategory(
      transaction.category === "Uncategorized" ? "" : transaction.category,
    );
    setNote(transaction.label === "Transaction" ? "" : transaction.label);

    const parsedDate = new Date(transaction.transaction_date);
    setTransactionDate(
      Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate,
    );
    setSelectedAccountId(transaction.account_id ?? null);
    setAccountDropdownOpen(false);
    setSaving(false);
    setSavingsAllocated(Number((transaction as any).savings_allocated) || 0);
    setInvestmentAllocated(Number((transaction as any).investment_allocated) || 0);
    setBudgetAllocated(Number((transaction as any).budget_allocated) || 0);
  }, [visible, transaction]);

  useEffect(() => {
    if (!visible || !user?.id) return;

    let cancelled = false;

    const loadAccounts = async () => {
      const data = await fetchAccounts(user.id, { includeArchived: true });
      if (cancelled) return;

      setAccounts(data);
      setSelectedAccountId(
        (current) => current ?? pickDefaultAccount(data)?.id ?? null,
      );
    };

    loadAccounts();

    return () => {
      cancelled = true;
    };
  }, [visible, user?.id]);

  useEffect(() => {
    if (!visible || !user?.id) return;

    let cancelled = false;

    const loadLockState = async () => {
      try {
        const raw = await AsyncStorage.getItem(PASSKEY_LOCK_KEY(user.id));
        if (cancelled) return;

        if (!raw) {
          setFailedAttempts(0);
          setLockoutUntil(null);
          setLockRemainingMs(0);
          return;
        }

        const parsed = JSON.parse(raw) as Partial<PasskeyLockState>;
        const attempts = Number(parsed.failedAttempts) || 0;
        const storedLockoutUntil =
          typeof parsed.lockoutUntil === "number" ? parsed.lockoutUntil : null;

        if (storedLockoutUntil && storedLockoutUntil > Date.now()) {
          setFailedAttempts(attempts);
          setLockoutUntil(storedLockoutUntil);
          setLockRemainingMs(storedLockoutUntil - Date.now());
          return;
        }

        await AsyncStorage.removeItem(PASSKEY_LOCK_KEY(user.id));
        if (cancelled) return;
        setFailedAttempts(0);
        setLockoutUntil(null);
        setLockRemainingMs(0);
      } catch (error) {
        console.error("Error loading passkey lock state:", error);
      }
    };

    loadLockState();

    return () => {
      cancelled = true;
    };
  }, [visible, user?.id]);

  useEffect(() => {
    if (!visible || !lockoutUntil) return;

    const tick = () => {
      const remaining = Math.max(0, lockoutUntil - Date.now());
      setLockRemainingMs(remaining);

      if (remaining === 0) {
        setLockoutUntil(null);
        setFailedAttempts(0);
        setVerifyError("");
        if (user?.id) {
          AsyncStorage.removeItem(PASSKEY_LOCK_KEY(user.id)).catch((error) => {
            console.error("Error clearing passkey lock state:", error);
          });
        }
      }
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [visible, lockoutUntil, user?.id]);

  const handleClose = () => {
    if (saving || verifying) return;
    onClose();
  };

  const handleUnlock = async () => {
    if (!user || !transaction || verifying) return;

    if (lockoutUntil && lockoutUntil > Date.now()) {
      return;
    }

    if (passkey.length !== 4) {
      setVerifyError("Enter your 4-digit passkey.");
      return;
    }

    setVerifying(true);
    setVerifyError("");

    try {
      const isValid = await verifyPasskey(user.id, passkey);

      if (!isValid) {
        const nextAttempts = failedAttempts + 1;
        setPasskey("");

        if (nextAttempts >= MAX_PASSKEY_ATTEMPTS) {
          const nextLockoutUntil = Date.now() + PASSKEY_LOCKOUT_MS;
          setFailedAttempts(nextAttempts);
          setLockoutUntil(nextLockoutUntil);
          setLockRemainingMs(PASSKEY_LOCKOUT_MS);
          setVerifyError("Too many tries. Try in 25m.");
          await AsyncStorage.setItem(
            PASSKEY_LOCK_KEY(user.id),
            JSON.stringify({
              failedAttempts: nextAttempts,
              lockoutUntil: nextLockoutUntil,
            } satisfies PasskeyLockState),
          );
        } else {
          const remaining = MAX_PASSKEY_ATTEMPTS - nextAttempts;
          setFailedAttempts(nextAttempts);
          setVerifyError(`Wrong passkey. ${remaining} left.`);
          await AsyncStorage.setItem(
            PASSKEY_LOCK_KEY(user.id),
            JSON.stringify({
              failedAttempts: nextAttempts,
              lockoutUntil: null,
            } satisfies PasskeyLockState),
          );
        }
        return;
      }

      setPasskey("");
      setFailedAttempts(0);
      setLockoutUntil(null);
      setLockRemainingMs(0);
      setVerifyError("");
      setUnlocked(true);
      await AsyncStorage.removeItem(PASSKEY_LOCK_KEY(user.id));
    } catch (error) {
      console.error("Error verifying passkey:", error);
      setVerifyError("Could not verify. Try again.");
    } finally {
      setVerifying(false);
    }
  };

  const handleSave = async () => {
    if (!user || !transaction || saving) return;

    const parsedAmount = parseFloat(amount);

    if (!amount.trim() || Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      showToast("warning", "Please enter a valid amount");
      return;
    }

    if (!category.trim()) {
      showToast("warning", "Please enter a category");
      return;
    }

    if (!selectedAccountId) {
      showToast("warning", "Please select an account");
      return;
    }

    const allocatedTotal = (Number(savingsAllocated) || 0) + (Number(investmentAllocated) || 0) + (Number(budgetAllocated) || 0);
    if (transaction.type === "income" && parsedAmount < allocatedTotal) {
      showToast("warning", "Amount below allocations");
      return;
    }

    setSaving(true);

    const { data: currentIncome } = transaction.type === "income"
      ? await supabase
          .from("bgtr_transactions")
          .select("category_id")
          .eq("id", transaction.id)
          .single()
      : { data: null };

    const previousCategoryId = currentIncome?.category_id ?? null;
    const categoryId = await resolveCategoryId(category, transaction.type);

    if (!categoryId) {
      setSaving(false);
      showToast("error", "Category not saved");
      return;
    }

    const { error } = await supabase
      .from("bgtr_transactions")
      .update({
        amount: parsedAmount,
        category_id: categoryId,
        account_id: selectedAccountId,
        description: note.trim(),
        transaction_date: transactionDate.toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", transaction.id)
      .eq("user_id", user.id);

    if (error) {
      console.error("Error updating transaction:", error);
      setSaving(false);
      showToast("error", "Update failed");
      return;
    }

    if (transaction.type === "income" && categoryId) {
      if (previousCategoryId !== categoryId) {
        await deleteBudgetAllocationsForIncome(transaction.id);
      }
      await autoFundBudgetsForIncome({
        userId: user.id,
        incomeId: transaction.id,
        incomeCategoryId: categoryId,
        incomeAmount: parsedAmount,
      });
    }

    setSaving(false);
    showToast("success", "Transaction updated");
    onSaved();
    onClose();
  };

  const isIncome = transaction?.type === "income";
  const accentColor = isIncome
    ? Colors.status.success
    : Colors.status.danger;
  const isLockedOut = !!lockoutUntil && lockRemainingMs > 0;
  const lockoutMinutes = Math.floor(lockRemainingMs / 60000);
  const lockoutSeconds = Math.floor((lockRemainingMs % 60000) / 1000);
  const lockoutLabel = `${String(lockoutMinutes).padStart(2, "0")}:${String(
    lockoutSeconds,
  ).padStart(2, "0")}`;

  const selectableAccounts = accounts.filter(
    (account) => !account.is_archived || account.id === selectedAccountId,
  );
  const selectedAccount =
    accounts.find((account) => account.id === selectedAccountId) ?? null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <KeyboardAvoidingView
          style={styles.keyboardView}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <View style={styles.card}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.scrollContent}
            >
              {!unlocked ? (
                <>
                  <Heading size="md" weight="semibold" style={styles.title}>
                    Passkey
                  </Heading>
                  <Body
                    size="sm"
                    color={Colors.text.secondary}
                    style={styles.message}
                  >
                    Enter your 4-digit passkey.
                  </Body>

                  <TextInput
                    style={[
                      styles.passkeyInput,
                      isLockedOut && styles.passkeyInputDisabled,
                    ]}
                    value={passkey}
                    onChangeText={(value) => {
                      setPasskey(value.replace(/\D/g, "").slice(0, 4));
                      setVerifyError("");
                    }}
                    placeholder="••••"
                    placeholderTextColor={Colors.text.light}
                    keyboardType="number-pad"
                    inputMode="numeric"
                    secureTextEntry
                    maxLength={4}
                    autoFocus
                    editable={!isLockedOut}
                  />

                  {isLockedOut ? (
                    <Body
                      size="sm"
                      color={Colors.status.danger}
                      style={styles.message}
                    >
                      Try again in {lockoutLabel}.
                    </Body>
                  ) : verifyError ? (
                    <View style={styles.errorRow}>
                      <Ionicons
                        name="alert-circle-outline"
                        size={14}
                        color={Colors.status.danger}
                      />
                      <Body size="sm" color={Colors.status.danger}>
                        {verifyError}
                      </Body>
                    </View>
                  ) : null}

                  <View style={styles.actions}>
                    <TouchableOpacity
                      style={[styles.button, styles.cancelButton]}
                      onPress={handleClose}
                      disabled={verifying}
                      activeOpacity={0.7}
                    >
                      <Body
                        size="md"
                        weight="semibold"
                        color={Colors.text.primary}
                      >
                        Cancel
                      </Body>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.button,
                        styles.primaryButton,
                        {
                          opacity: verifying || isLockedOut ? 0.5 : 1,
                        },
                      ]}
                      onPress={handleUnlock}
                      disabled={verifying || isLockedOut}
                      activeOpacity={0.8}
                    >
                      {verifying ? (
                        <ActivityIndicator color={Colors.text.inverse} />
                      ) : (
                        <Body
                          size="md"
                          weight="semibold"
                          color={Colors.text.inverse}
                        >
                          Unlock
                        </Body>
                      )}
                    </TouchableOpacity>
                  </View>
                </>
              ) : (
                <>
                  <View style={styles.headerRow}>
                    <View style={styles.headerText}>
                      <Heading size="md" weight="semibold" numberOfLines={1}>
                        Edit
                      </Heading>
                      <View
                        style={[
                          styles.typeBadge,
                          { backgroundColor: accentColor + "15" },
                        ]}
                      >
                        <Body
                          size="sm"
                          weight="semibold"
                          color={accentColor}
                        >
                          {isIncome ? "Income" : "Expense"}
                        </Body>
                      </View>
                    </View>

                    <TouchableOpacity
                      style={styles.closeButton}
                      onPress={handleClose}
                      disabled={saving}
                      activeOpacity={0.7}
                    >
                      <Ionicons
                        name="close"
                        size={20}
                        color={Colors.text.primary}
                      />
                    </TouchableOpacity>
                  </View>

                  <View style={styles.fieldGroup}>
                    <Label weight="semibold" color={Colors.text.primary}>
                      Amount
                    </Label>
                    <TextInput
                      style={styles.input}
                      value={amount}
                      onChangeText={setAmount}
                      keyboardType="decimal-pad"
                      placeholder="0.00"
                      placeholderTextColor={Colors.text.light}
                    />
                  </View>

                  <View style={styles.fieldGroup}>
                    <Label weight="semibold" color={Colors.text.primary}>
                      Account
                    </Label>
                    <TouchableOpacity
                      style={styles.input}
                      onPress={() => setAccountDropdownOpen((prev) => !prev)}
                      activeOpacity={0.7}
                    >
                      <View style={styles.accountDropdownTrigger}>
                        <Body
                          size="md"
                          style={styles.accountName}
                          numberOfLines={1}
                          color={
                            selectedAccount
                              ? Colors.text.primary
                              : Colors.text.light
                          }
                        >
                          {selectedAccount
                            ? formatAccountName(selectedAccount.name)
                            : "Select account"}
                        </Body>
                        <Ionicons
                          name={
                            accountDropdownOpen
                              ? "chevron-up"
                              : "chevron-down"
                          }
                          size={18}
                          color={Colors.text.secondary}
                        />
                      </View>
                    </TouchableOpacity>

                    {accountDropdownOpen && (
                      <View style={styles.accountDropdownPanel}>
                        <ScrollView
                          style={styles.accountDropdownList}
                          nestedScrollEnabled
                          keyboardShouldPersistTaps="handled"
                        >
                          {selectableAccounts.map((account) => {
                            const isSelected = account.id === selectedAccountId;
                            return (
                              <TouchableOpacity
                                key={account.id}
                                style={[
                                  styles.accountDropdownItem,
                                  isSelected &&
                                    styles.accountDropdownItemActive,
                                ]}
                                onPress={() => {
                                  setSelectedAccountId(account.id);
                                  setAccountDropdownOpen(false);
                                }}
                              >
                                <Body
                                  size="sm"
                                  style={styles.accountName}
                                  numberOfLines={1}
                                  weight={isSelected ? "semibold" : "regular"}
                                  color={
                                    isSelected
                                      ? Colors.primary
                                      : Colors.text.primary
                                  }
                                >
                                  {formatAccountName(account.name)}
                                  {account.is_archived ? " (archived)" : ""}
                                </Body>
                                {isSelected && (
                                  <Ionicons
                                    name="checkmark"
                                    size={16}
                                    color={Colors.primary}
                                  />
                                )}
                              </TouchableOpacity>
                            );
                          })}

                          {selectableAccounts.length === 0 && (
                            <Body
                              size="sm"
                              color={Colors.text.secondary}
                              style={styles.accountDropdownEmpty}
                            >
                              No accounts available.
                            </Body>
                          )}
                        </ScrollView>
                      </View>
                    )}
                  </View>

                  <TransactionDateField
                    value={transactionDate}
                    onChange={setTransactionDate}
                    maximumDate={new Date()}
                    containerStyle={styles.fieldGroup}
                    inputStyle={styles.input}
                  />

                  <View style={styles.fieldGroup}>
                    <Label weight="semibold" color={Colors.text.primary}>
                      Category
                    </Label>
                    <TextInput
                      style={styles.input}
                      value={category}
                      onChangeText={setCategory}
                      placeholder="e.g. Food"
                      placeholderTextColor={Colors.text.light}
                    />
                  </View>

                  <View style={styles.fieldGroup}>
                    <Label weight="semibold" color={Colors.text.primary}>
                      Note
                    </Label>
                    <TextInput
                      style={[styles.input, styles.noteInput]}
                      value={note}
                      onChangeText={setNote}
                      placeholder="Optional"
                      placeholderTextColor={Colors.text.light}
                      multiline
                      numberOfLines={3}
                    />
                  </View>

                  <View style={styles.actions}>
                    <TouchableOpacity
                      style={[styles.button, styles.cancelButton]}
                      onPress={handleClose}
                      disabled={saving}
                      activeOpacity={0.7}
                    >
                      <Body
                        size="md"
                        weight="semibold"
                        color={Colors.text.primary}
                      >
                        Cancel
                      </Body>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.button,
                        styles.primaryButton,
                        { opacity: saving ? 0.7 : 1 },
                      ]}
                      onPress={handleSave}
                      disabled={saving}
                      activeOpacity={0.8}
                    >
                      {saving ? (
                        <ActivityIndicator color={Colors.text.inverse} />
                      ) : (
                        <Body
                          size="md"
                          weight="semibold"
                          color={Colors.text.inverse}
                        >
                          Save
                        </Body>
                      )}
                    </TouchableOpacity>
                  </View>
                </>
              )}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}
