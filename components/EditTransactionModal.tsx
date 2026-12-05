import { Body, Heading, Label } from "@/components/Text";
import { TransactionDateField } from "@/components/TransactionDateField";
import { Colors } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { Transaction } from "@/data/types";
import { resolveCategoryId } from "@/lib/categories";
import { supabase } from "@/lib/supabase";
import { verifyPasskey } from "@/lib/verifyPasskey";
import { Ionicons } from "@expo/vector-icons";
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

  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [note, setNote] = useState("");
  const [transactionDate, setTransactionDate] = useState(new Date());
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible || !transaction) return;

    setPasskey("");
    setUnlocked(false);
    setVerifying(false);
    setVerifyError("");
    setAmount(String(transaction.amount));
    setCategory(
      transaction.category === "Uncategorized" ? "" : transaction.category,
    );
    setNote(transaction.label === "Transaction" ? "" : transaction.label);

    const parsedDate = new Date(transaction.transaction_date);
    setTransactionDate(
      Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate,
    );
    setSaving(false);
  }, [visible, transaction]);

  const handleClose = () => {
    if (saving || verifying) return;
    onClose();
  };

  const handleUnlock = async () => {
    if (!user || !transaction || verifying) return;

    if (passkey.length !== 4) {
      setVerifyError("Enter your 4-digit passkey.");
      return;
    }

    setVerifying(true);
    setVerifyError("");

    try {
      const isValid = await verifyPasskey(user.id, passkey);

      if (!isValid) {
        setVerifyError("Incorrect passkey. Please try again.");
        setPasskey("");
        return;
      }

      setPasskey("");
      setUnlocked(true);
    } catch (error) {
      console.error("Error verifying passkey:", error);
      setVerifyError("Could not verify your passkey. Please try again.");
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

    setSaving(true);

    const categoryId = await resolveCategoryId(category, transaction.type);

    if (!categoryId) {
      setSaving(false);
      showToast("error", "Failed to save category");
      return;
    }

    const { error } = await supabase
      .from("bgtr_transactions")
      .update({
        amount: parsedAmount,
        category_id: categoryId,
        description: note.trim(),
        transaction_date: transactionDate.toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", transaction.id)
      .eq("user_id", user.id);

    if (error) {
      console.error("Error updating transaction:", error);
      setSaving(false);
      showToast("error", "Failed to update transaction");
      return;
    }

    setSaving(false);
    showToast("success", "Transaction updated successfully");
    onSaved();
    onClose();
  };

  const isIncome = transaction?.type === "income";
  const accentColor = isIncome
    ? Colors.status.success
    : Colors.status.danger;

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
                  <View style={styles.lockCircle}>
                    <Ionicons
                      name="lock-closed-outline"
                      size={26}
                      color={Colors.primary}
                    />
                  </View>

                  <Heading size="md" weight="semibold" style={styles.title}>
                    Passkey required
                  </Heading>
                  <Body
                    size="sm"
                    color={Colors.text.secondary}
                    style={styles.message}
                  >
                    Enter your 4-digit passkey to review this transaction.
                  </Body>

                  <TextInput
                    style={styles.passkeyInput}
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
                  />

                  {verifyError ? (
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
                        { opacity: verifying ? 0.7 : 1 },
                      ]}
                      onPress={handleUnlock}
                      disabled={verifying}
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
                    <View>
                      <Heading size="md" weight="semibold">
                        Edit transaction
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
                      placeholder="Optional note"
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
                          Save changes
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
