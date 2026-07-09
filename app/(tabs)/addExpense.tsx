import { Body, Heading, Label } from "@/components/Text";
import { BorderRadius, Colors, Spacing } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

const EXPENSE_LABELS = [
  "Food",
  "Rent",
  "Transport",
  "Utilities",
  "Health",
  "Entertainment",
  "Other",
];

export default function AddExpenseScreen() {
  const [amount, setAmount] = useState("");
  const [label, setLabel] = useState("");
  const [note, setNote] = useState("");
  const [otherLabel, setOtherLabel] = useState("");
  const [labelPickerVisible, setLabelPickerVisible] = useState(false);

  const handleSave = () => {
    const finalLabel = label === "Other" ? otherLabel.trim() : label;

    if (!amount.trim()) {
      // TODO: surface a validation error in the UI
      return;
    }
    if (!finalLabel) {
      // TODO: surface a validation error in the UI
      return;
    }

    // TODO: send { amount, label: finalLabel, note } to Supabase (bgtr_transactions)

    router.back();
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View style={styles.headerRow}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.closeBtn}
          >
            <Ionicons name="close" size={24} color={Colors.text.primary} />
          </TouchableOpacity>
          <Heading size="md" weight="semibold">
            Add Expense
          </Heading>
          <View style={styles.closeBtn} />
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.card}>
            <Label weight="semibold" color={Colors.text.primary}>
              Amount
            </Label>
            <TextInput
              style={styles.input}
              placeholder="0.00"
              placeholderTextColor={Colors.text.light}
              keyboardType="decimal-pad"
              value={amount}
              onChangeText={setAmount}
            />

            <Label
              weight="semibold"
              color={Colors.text.primary}
              style={styles.fieldLabel}
            >
              Label
            </Label>
            <TouchableOpacity
              style={styles.input}
              onPress={() => setLabelPickerVisible(true)}
              activeOpacity={0.7}
            >
              <View style={styles.dropdownRow}>
                <Text
                  style={{
                    color: label ? Colors.text.primary : Colors.text.light,
                    fontFamily: "Inter_400Regular",
                  }}
                >
                  {label || "Select a label"}
                </Text>
                <Ionicons
                  name="chevron-down"
                  size={18}
                  color={Colors.text.secondary}
                />
              </View>
            </TouchableOpacity>

            {label === "Other" && (
              <>
                <Label
                  weight="semibold"
                  color={Colors.text.primary}
                  style={styles.fieldLabel}
                >
                  Specify label
                </Label>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Car repair"
                  placeholderTextColor={Colors.text.light}
                  value={otherLabel}
                  onChangeText={setOtherLabel}
                />
              </>
            )}

            <Label
              weight="semibold"
              color={Colors.text.primary}
              style={styles.fieldLabel}
            >
              Note
            </Label>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Optional note"
              placeholderTextColor={Colors.text.light}
              multiline
              value={note}
              onChangeText={setNote}
            />
          </View>

          <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
            <Body size="md" weight="semibold" color={Colors.text.inverse}>
              Save Expense
            </Body>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Label picker modal */}
      <Modal
        visible={labelPickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setLabelPickerVisible(false)}
      >
        <Pressable
          style={styles.pickerOverlay}
          onPress={() => setLabelPickerVisible(false)}
        >
          <View style={styles.pickerContainer}>
            <Label
              weight="semibold"
              color={Colors.text.primary}
              style={styles.pickerTitle}
            >
              Select a label
            </Label>
            {EXPENSE_LABELS.map((option) => (
              <TouchableOpacity
                key={option}
                style={styles.pickerItem}
                onPress={() => {
                  setLabel(option);
                  if (option !== "Other") setOtherLabel("");
                  setLabelPickerVisible(false);
                }}
              >
                <Body
                  size="md"
                  color={label === option ? Colors.accent : Colors.text.primary}
                  weight={label === option ? "semibold" : "regular"}
                >
                  {option}
                </Body>
                {label === option && (
                  <Ionicons name="checkmark" size={18} color={Colors.accent} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </Pressable>
      </Modal>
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
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
    paddingTop: 40,
    paddingBottom: Spacing.lg,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
  },
  fieldLabel: {
    marginTop: Spacing.md,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    marginTop: Spacing.sm,
    color: Colors.text.primary,
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: "top",
  },
  saveButton: {
    marginTop: Spacing.xl,
    backgroundColor: Colors.status.danger,
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.md,
    alignItems: "center",
  },
  dropdownRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  pickerOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.3)",
    justifyContent: "flex-end",
  },
  pickerContainer: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    paddingHorizontal: Spacing["2xl"],
    paddingTop: Spacing.lg,
    paddingBottom: Spacing["3xl"],
  },
  pickerTitle: {
    marginBottom: Spacing.md,
    textAlign: "center",
  },
  pickerItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
});