import { Button } from "@/components/Button";
import { Body, Heading, Label } from "@/components/Text";
import { BorderRadius, Colors, Spacing } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import SuccessToast from "@/components/SuccessToast";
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

const addTransaction = async (transaction: {
  id: string;
  label: string;
  category: string;
  amount: number;
  type: "income" | "expense";
  date: string;
  icon: React.ComponentProps<typeof Ionicons>["name"];
  color: string;
}) => {
  console.log("Transaction saved locally", transaction);
};

const CATEGORY_CHIPS = [
  { id: "1", label: "Food", iconName: "restaurant-outline" as const },
  { id: "2", label: "Transport", iconName: "car-outline" as const },
  {
    id: "3",
    label: "Entertainment",
    iconName: "game-controller-outline" as const,
  },
  { id: "4", label: "Utilities", iconName: "bulb-outline" as const },
  { id: "5", label: "Health", iconName: "heart-outline" as const },
  { id: "6", label: "Shopping", iconName: "bag-outline" as const },
  { id: "7", label: "Education", iconName: "school-outline" as const },
  { id: "8", label: "Other", iconName: "ellipsis-horizontal-outline" as const },
];

const INCOME_CATEGORY_CHIPS = [
  { id: "1", label: "Salary", iconName: "briefcase-outline" as const },
  { id: "2", label: "Freelance", iconName: "laptop-outline" as const },
  { id: "3", label: "Investment", iconName: "trending-up-outline" as const },
  { id: "4", label: "Gift", iconName: "gift-outline" as const },
  { id: "5", label: "Other", iconName: "ellipsis-horizontal-outline" as const },
];

interface CategoryChipProps {
  label: string;
  iconName: React.ComponentProps<typeof Ionicons>["name"];
  selected: boolean;
  onPress: () => void;
}

const CategoryChip = ({
  label,
  iconName,
  selected,
  onPress,
}: CategoryChipProps) => (
  <TouchableOpacity
    style={[styles.chip, selected && styles.chipSelected]}
    onPress={onPress}
  >
    <Ionicons
      name={iconName}
      size={16}
      color={selected ? Colors.primary : Colors.text.secondary}
    />
    <Label
      weight={selected ? "semibold" : "light"}
      color={selected ? Colors.primary : Colors.text.secondary}
    >
      {label}
    </Label>
  </TouchableOpacity>
);

export default function AddTransactionScreen() {
  const { type } = useLocalSearchParams<{ type: "income" | "expense" }>();
  const transactionType = type || "expense";
  const isIncome = transactionType === "income";

  const [amount, setAmount] = useState("0");
  const [labelText, setLabelText] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("1");
  const [note, setNote] = useState("");
  const [showToast, setShowToast] = useState(false);

  const chips = isIncome ? INCOME_CATEGORY_CHIPS : CATEGORY_CHIPS;

  const handleSave = async () => {
    try {
      const parsedAmount = parseFloat(amount);
      if (isNaN(parsedAmount) || parsedAmount <= 0) return;

      const selectedChip = chips.find((c) => c.id === selectedCategory);
      const categoryLabel = selectedChip ? selectedChip.label : "Other";
      const icon = selectedChip
        ? selectedChip.iconName
        : "ellipsis-horizontal-outline";
      const id =
        Date.now().toString() + Math.random().toString(36).substring(7);
      const date = new Date().toISOString().split("T")[0];
      const color = isIncome ? Colors.status.success : Colors.status.danger;

      await addTransaction({
        id,
        label: labelText || categoryLabel,
        category: categoryLabel,
        amount: parsedAmount,
        type: transactionType,
        date,
        icon,
        color,
      });
      
      if (isIncome) {
        setShowToast(true);
        setTimeout(() => {
          setShowToast(false);
          router.back();
        }, 1500);
      } else {
        router.back();
      }
    } catch (error) {
      console.error("Error saving transaction:", error);
    }
  };

  const handleNumberPress = (num: string) => {
    if (amount === "0") {
      setAmount(num);
    } else if (amount.length < 10) {
      setAmount(amount + num);
    }
  };

  const handleDot = () => {
    if (!amount.includes(".")) {
      setAmount(amount + ".");
    }
  };

  const handleDelete = () => {
    if (amount.length > 1) {
      setAmount(amount.slice(0, -1));
    } else {
      setAmount("0");
    }
  };

  const displayAmount = isNaN(parseFloat(amount))
    ? "0"
    : parseFloat(amount).toLocaleString();

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <SafeAreaView style={styles.container}>
        {/* Handle */}
        <View style={styles.handle}>
          <View style={styles.handleBar} />
        </View>

        {/* Header */}
        <View style={styles.headerRow}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.closeBtn}
          >
            <Ionicons name="close" size={24} color={Colors.text.primary} />
          </TouchableOpacity>
          <Heading size="md" weight="semibold" style={styles.headerTitle}>
            {isIncome ? "Add Income" : "Add Expense"}
          </Heading>
          <View style={styles.closeBtn} />
        </View>

        <ScrollView
          style={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Amount display */}
          <View
            style={[
              styles.amountSection,
              {
                backgroundColor: isIncome
                  ? Colors.status.success + "10"
                  : Colors.status.danger + "08",
              },
            ]}
          >
            <Label
              color={isIncome ? Colors.status.success : Colors.status.danger}
              weight="semibold"
            >
              {isIncome ? "INCOME" : "EXPENSE"}
            </Label>
            <View style={styles.amountRow}>
              <Heading size="xl" weight="bold" color={Colors.text.primary}>
                MWK {displayAmount}
              </Heading>
            </View>
          </View>

          {/* Numpad */}
          <View style={styles.numpadSection}>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
              <TouchableOpacity
                key={num}
                style={styles.numpadButton}
                onPress={() => handleNumberPress(num.toString())}
              >
                <Body size="lg" weight="semibold">
                  {num}
                </Body>
              </TouchableOpacity>
            ))}
          </View>
          <View style={styles.numpadRow}>
            <TouchableOpacity style={styles.numpadButton} onPress={handleDot}>
              <Body size="lg" weight="semibold">
                .
              </Body>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.numpadButton}
              onPress={() => handleNumberPress("0")}
            >
              <Body size="lg" weight="semibold">
                0
              </Body>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.numpadButton}
              onPress={handleDelete}
            >
              <Ionicons
                name="backspace-outline"
                size={22}
                color={Colors.text.primary}
              />
            </TouchableOpacity>
          </View>

          {/* Label */}
          <View style={styles.fieldSection}>
            <Label weight="semibold" color={Colors.text.primary}>
              Label
            </Label>
            <TextInput
              style={styles.input}
              placeholder="e.g., Salary, Groceries"
              placeholderTextColor={Colors.text.light}
              value={labelText}
              onChangeText={setLabelText}
            />
          </View>

          {/* Category chips */}
          <View style={styles.fieldSection}>
            <Label weight="semibold" color={Colors.text.primary}>
              Category
            </Label>
            <View style={styles.chipsContainer}>
              {chips.map((chip) => (
                <CategoryChip
                  key={chip.id}
                  label={chip.label}
                  iconName={chip.iconName}
                  selected={selectedCategory === chip.id}
                  onPress={() => setSelectedCategory(chip.id)}
                />
              ))}
            </View>
          </View>

          {/* Note */}
          <View style={styles.fieldSection}>
            <Label weight="semibold" color={Colors.text.primary}>
              Note <Label color={Colors.text.light}>(optional)</Label>
            </Label>
            <TextInput
              style={[styles.input, styles.noteInput]}
              placeholder="Add a note..."
              placeholderTextColor={Colors.text.light}
              value={note}
              onChangeText={setNote}
              multiline
              numberOfLines={3}
            />
          </View>

          <View style={{ height: Spacing["3xl"] }} />
        </ScrollView>

        {/* Save button */}
        <View style={styles.footer}>
          <Button
            label="Save"
            onPress={handleSave}
            variant="primary"
            size="lg"
            style={styles.saveButton}
          />
        </View>
        {showToast && <SuccessToast message="Income saved successfully" />}
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  handle: {
    alignItems: "center",
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
  },
  handleBar: {
    width: 40,
    height: 4,
    backgroundColor: Colors.divider,
    borderRadius: BorderRadius.full,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.lg,
  },
  closeBtn: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    textAlign: "center",
  },
  content: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
  },
  amountSection: {
    alignItems: "center",
    paddingVertical: Spacing["2xl"],
    marginBottom: Spacing.lg,
    borderRadius: BorderRadius.lg,
  },
  amountRow: {
    marginTop: Spacing.sm,
  },
  numpadSection: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: Spacing.md,
    gap: Spacing.sm,
  },
  numpadRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: Spacing["2xl"],
    gap: Spacing.sm,
  },
  numpadButton: {
    width: "31%",
    aspectRatio: 1.8,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.surface,
    justifyContent: "center",
    alignItems: "center",
  },
  fieldSection: {
    marginBottom: Spacing["2xl"],
    gap: Spacing.sm,
  },
  input: {
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    fontSize: 16,
    color: Colors.text.primary,
    fontFamily: "Inter_400Regular",
    borderWidth: 1,
    borderColor: Colors.border,
  },
  noteInput: {
    height: 80,
    textAlignVertical: "top",
  },
  chipsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  chip: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.pill,
    alignItems: "center",
    flexDirection: "row",
    gap: Spacing.xs,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipSelected: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accent,
  },
  footer: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
  },
  saveButton: {
    width: "100%",
  },
});
