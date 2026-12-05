import { Button } from "@/components/Button";
import { Body, Heading, Label } from "@/components/Text";
import { TransactionDateField } from "@/components/TransactionDateField";
import { Colors, Spacing } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { useToast } from "@/context/ToastContext";
import { resolveCategoryId } from "@/lib/categories";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { addTransactionStyles as styles } from "@/styles/add-transaction.styles";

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
  const { user } = useAuth();

  const [amount, setAmount] = useState("0");
  const [labelText, setLabelText] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("1");
  const [otherCategory, setOtherCategory] = useState("");
  const [note, setNote] = useState("");
  const [transactionDate, setTransactionDate] = useState(new Date());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { showToast } = useToast();

  const chips = isIncome ? INCOME_CATEGORY_CHIPS : CATEGORY_CHIPS;
  const selectedChipLabel = chips.find(
    (chip) => chip.id === selectedCategory,
  )?.label;
  const isCustomCategory = selectedChipLabel === "Other";

  const handleSave = async () => {
    if (isSubmitting) return;

    try {
      const parsedAmount = parseFloat(amount);
      if (isNaN(parsedAmount) || parsedAmount <= 0) {
        showToast("warning", "Please enter a valid amount");
        return;
      }

      if (!user) {
        showToast("error", "You must be signed in to save a transaction");
        return;
      }

      const selectedChip = chips.find((c) => c.id === selectedCategory);
      const categoryLabel = selectedChip ? selectedChip.label : "Other";
      const customCategory = otherCategory.trim();

      if (categoryLabel === "Other" && !customCategory) {
        showToast("warning", "Please enter a category name");
        return;
      }

      setIsSubmitting(true);

      let categoryId: string | null = null;

      if (categoryLabel === "Other") {
        categoryId = await resolveCategoryId(customCategory, transactionType);

        if (!categoryId) {
          setIsSubmitting(false);
          showToast("error", "Failed to save category");
          return;
        }
      }

      const { error } = await supabase.from("bgtr_transactions").insert({
        user_id: user.id,
        category_id: categoryId,
        type: transactionType,
        amount: parsedAmount,
        description:
          labelText.trim() ||
          note.trim() ||
          (categoryLabel === "Other" ? customCategory : categoryLabel),
        transaction_date: transactionDate.toISOString(),
      });

      if (error) {
        console.error("Error saving transaction:", error);
        setIsSubmitting(false);
        showToast("error", `Failed to save ${transactionType}`);
        return;
      }

      setIsSubmitting(false);
      showToast(
        "success",
        `${isIncome ? "Income" : "Expense"} added successfully`,
      );
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace("/(tabs)");
      }
    } catch (error) {
      console.error("Error saving transaction:", error);
      setIsSubmitting(false);
      showToast("error", `Failed to save ${transactionType}`);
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
                  onPress={() => {
                    setSelectedCategory(chip.id);
                    if (chip.label !== "Other") {
                      setOtherCategory("");
                    }
                  }}
                />
              ))}
            </View>
          </View>

          {isCustomCategory && (
            <View style={styles.fieldSection}>
              <Label weight="semibold" color={Colors.text.primary}>
                Specify category
              </Label>
              <TextInput
                style={styles.input}
                placeholder="e.g., Car repair"
                placeholderTextColor={Colors.text.light}
                value={otherCategory}
                onChangeText={setOtherCategory}
              />
            </View>
          )}

          <TransactionDateField
            value={transactionDate}
            onChange={setTransactionDate}
            maximumDate={new Date()}
            containerStyle={styles.fieldSection}
            inputStyle={styles.input}
          />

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
            isLoading={isSubmitting}
          />
        </View>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

