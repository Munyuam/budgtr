import { Body, Heading, Label } from "@/components/Text";
import { BorderRadius, Colors, Shadows, Spacing } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { useState, useEffect } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/context/AuthContext";

type IoniconsName = React.ComponentProps<typeof Ionicons>["name"];

const CATEGORY_ICONS: Record<string, IoniconsName> = {
  Food: "restaurant-outline",
  Rent: "home-outline",
  Transport: "car-outline",
  Utilities: "bulb-outline",
  Health: "medkit-outline",
  Entertainment: "game-controller-outline",
  Education: "school-outline",
  Shopping: "bag-outline",
  Internet: "wifi-outline",
  Phone: "call-outline",
  Fuel: "flame-outline",
  Travel: "airplane-outline",
  Insurance: "shield-checkmark-outline",
  "Personal Care": "sparkles-outline",
  Clothing: "shirt-outline",
  "Home Maintenance": "hammer-outline",
  Taxes: "receipt-outline",
  Other: "ellipsis-horizontal-outline",
};

const CATEGORY_COLORS: Record<string, string> = {
  Food: "#FF9800",
  Rent: "#3F51B5",
  Transport: "#2196F3",
  Utilities: "#9C27B0",
  Health: "#4CAF50",
  Entertainment: "#E91E63",
  Education: "#00BCD4",
  Shopping: "#FF5722",
  Internet: "#009688",
  Phone: "#795548",
  Fuel: "#F44336",
  Travel: "#03A9F4",
  Insurance: "#607D8B",
  "Personal Care": "#EC407A",
  Clothing: "#8BC34A",
  "Home Maintenance": "#FFC107",
  Taxes: "#616161",
  Other: "#607D8B",
};

interface BudgetCardProps {
  budget: any;
}

const BudgetCard = ({ budget }: BudgetCardProps) => {
  const percentage = Math.min((budget.spent / budget.budgeted) * 100, 100);
  const isWarning = percentage >= 80;
  const isOver = percentage >= 100;
  const barColor = isOver
    ? Colors.status.danger
    : isWarning
      ? Colors.status.warning
      : Colors.accent;
  const iconName =
    CATEGORY_ICONS[budget.category] || "ellipsis-horizontal-outline";
  const iconColor = CATEGORY_COLORS[budget.category] || Colors.accent;

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.categoryLeft}>
          <View
            style={[
              styles.categoryIconBg,
              { backgroundColor: iconColor + "18" },
            ]}
          >
            <Ionicons name={iconName} size={20} color={iconColor} />
          </View>
          <View>
            <Body size="md" weight="semibold">
              {budget.category}
            </Body>
            <Label color={Colors.text.secondary}>
              MWK {budget.spent.toLocaleString()} of MWK{" "}
              {budget.budgeted.toLocaleString()}
            </Label>
          </View>
        </View>
        <View
          style={[styles.percentageBadge, { backgroundColor: barColor + "15" }]}
        >
          <Body size="sm" weight="semibold" color={barColor}>
            {percentage.toFixed(0)}%
          </Body>
        </View>
      </View>

      {/* Progress bar */}
      <View style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            {
              width: `${percentage}%` as any,
              backgroundColor: barColor,
            },
          ]}
        />
      </View>

      {isWarning && !isOver && (
        <View style={styles.warningRow}>
          <Ionicons
            name="warning-outline"
            size={12}
            color={Colors.status.warning}
          />
          <Label color={Colors.status.warning}> Running low on budget</Label>
        </View>
      )}
      {isOver && (
        <View style={styles.warningRow}>
          <Ionicons
            name="alert-circle-outline"
            size={12}
            color={Colors.status.danger}
          />
          <Label color={Colors.status.danger}> Budget exceeded</Label>
        </View>
      )}
    </View>
  );
};

export default function BudgetScreen() {
  const [budgets, setBudgets] = useState<any[]>([]);
  const [addBudgetVisible, setAddBudgetVisible] = useState(false);
  const [budgetCategory, setBudgetCategory] = useState("");
  const [budgetCategoryId, setBudgetCategoryId] = useState<string | null>(null);
  const [budgetAmount, setBudgetAmount] = useState("");
  const [budgetError, setBudgetError] = useState("");
  const { user } = useAuth();

  // Category dropdown state
  const [expenseCategories, setExpenseCategories] = useState<any[]>([]);
  const [categoryDropdownOpen, setCategoryDropdownOpen] = useState(false);
  const [categorySearch, setCategorySearch] = useState("");

  const fetchCategories = async () => {
    const { data, error } = await supabase
      .from("bgtr_categories")
      .select("*")
      .eq("type", "expense");

    if (error) {
      console.error("Error fetching categories:", error);
      return;
    }

    setExpenseCategories(data || []);
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  // Default to the first category once categories load, if nothing selected yet
  useEffect(() => {
    if (expenseCategories.length > 0 && !budgetCategory) {
      setBudgetCategory(expenseCategories[0].name);
      setBudgetCategoryId(expenseCategories[0].id);
    }
  }, [expenseCategories]);

  const filteredCategories = expenseCategories.filter((cat) =>
    cat.name.toLowerCase().includes(categorySearch.toLowerCase())
  );

  const handleAddBudget = async () => {
    const amountValue = parseFloat(budgetAmount);
    if (!budgetAmount.trim() || isNaN(amountValue) || amountValue <= 0) {
      setBudgetError("Please enter a valid amount.");
      return;
    }
    if (!budgetCategoryId) {
      setBudgetError("Please select a category.");
      return;
    }
    if (!user) return;

    const { error } = await supabase.from("bgtr_budgets").insert({
      user_id: user.id,
      category_id: budgetCategoryId,
      budgeted_amount: amountValue,
    });

    if (error) {
      console.error("Error adding budget:", error);
      setBudgetError("Failed to add budget. Check if table exists.");
      return;
    }

    await fetchCategories();
    setAddBudgetVisible(false);
    setBudgetAmount("");
    setBudgetCategory(expenseCategories[0]?.name || "");
    setBudgetCategoryId(expenseCategories[0]?.id || null);
    setBudgetError("");
    setCategoryDropdownOpen(false);
    setCategorySearch("");
  };

  const 

  const totalBudgeted = budgets.reduce((sum, b) => sum + b.budgeted, 0);
  const totalSpent = budgets.reduce((sum, b) => sum + b.spent, 0);
  const spentPercentage =
    totalBudgeted > 0 ? (totalSpent / totalBudgeted) * 100 : 0;
  const remaining = totalBudgeted - totalSpent;

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.headerContainer}>
          <Heading size="lg" weight="semibold">
            Monthly Budget
          </Heading>
          <Label color={Colors.text.secondary}>June 2026</Label>
        </View>

        {/* Overview card */}
        <View style={[styles.overviewCard, Shadows.md]}>
          <View style={styles.overviewStats}>
            <View style={styles.statItem}>
              <View style={styles.statIconWrapper}>
                <Ionicons
                  name="wallet-outline"
                  size={18}
                  color={Colors.accent}
                />
              </View>
              <Label color={Colors.text.secondary}>Budgeted</Label>
              <Body size="lg" weight="semibold">
                MWK {totalBudgeted.toLocaleString()}
              </Body>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <View
                style={[
                  styles.statIconWrapper,
                  { backgroundColor: Colors.status.danger + "12" },
                ]}
              >
                <Ionicons
                  name="card-outline"
                  size={18}
                  color={Colors.status.danger}
                />
              </View>
              <Label color={Colors.text.secondary}>Spent</Label>
              <Body size="lg" weight="semibold" color={Colors.status.danger}>
                MWK {totalSpent.toLocaleString()}
              </Body>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <View
                style={[
                  styles.statIconWrapper,
                  { backgroundColor: Colors.status.success + "12" },
                ]}
              >
                <Ionicons
                  name="cash-outline"
                  size={18}
                  color={Colors.status.success}
                />
              </View>
              <Label color={Colors.text.secondary}>Remaining</Label>
              <Body size="lg" weight="semibold" color={Colors.status.success}>
                MWK {remaining.toLocaleString()}
              </Body>
            </View>
          </View>

          <View style={styles.overallProgressSection}>
            <View style={styles.progressLabelRow}>
              <Label color={Colors.text.secondary}>Overall spending</Label>
              <Body
                size="sm"
                weight="semibold"
                color={
                  spentPercentage > 80
                    ? Colors.status.warning
                    : Colors.text.secondary
                }
              >
                {spentPercentage.toFixed(0)}%
              </Body>
            </View>
            <View style={styles.progressTrackLg}>
              <View
                style={[
                  styles.progressFillLg,
                  {
                    width: `${Math.min(spentPercentage, 100)}%` as any,
                    backgroundColor:
                      spentPercentage > 80
                        ? Colors.status.warning
                        : Colors.accent,
                  },
                ]}
              />
            </View>
          </View>
        </View>

        {/* Category breakdown */}
        <View style={styles.categoriesContainer}>
          <Heading size="md" weight="semibold" style={styles.sectionTitle}>
            By Category
          </Heading>
          {budgets.map((budget) => (
            <BudgetCard key={budget.id} budget={budget} />
          ))}
          {budgets.length === 0 && (
            <View style={{ padding: Spacing.lg, alignItems: "center" }}>
              <Label color={Colors.text.secondary}>
                No budgets set up yet.
              </Label>
            </View>
          )}
        </View>

        <View style={{ height: Spacing["3xl"] }} />
      </ScrollView>

      {/* FAB */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => setAddBudgetVisible(true)}
      >
        <Ionicons name="add" size={28} color={Colors.primary} />
      </TouchableOpacity>

      {/* Add Budget Modal */}
      <Modal
        visible={addBudgetVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setAddBudgetVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalKeyboardView}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <Pressable
            style={styles.modalOverlay}
            onPress={() => setAddBudgetVisible(false)}
          >
            <Pressable style={styles.modalCard} onPress={() => {}}>
              <View style={styles.modalHeader}>
                <Heading size="md" weight="semibold">
                  New Budget
                </Heading>
                <TouchableOpacity onPress={() => setAddBudgetVisible(false)}>
                  <Ionicons name="close" size={24} color={Colors.text.primary} />
                </TouchableOpacity>
              </View>

              <Label
                weight="semibold"
                color={Colors.text.primary}
                style={styles.modalFieldLabel}
              >
                Category
              </Label>

              {/* Dropdown trigger */}
              <TouchableOpacity
                style={styles.dropdownTrigger}
                onPress={() => setCategoryDropdownOpen((prev) => !prev)}
              >
                <View style={styles.dropdownTriggerLeft}>
                  <Ionicons
                    name={
                      CATEGORY_ICONS[budgetCategory] ||
                      "ellipsis-horizontal-outline"
                    }
                    size={18}
                    color={CATEGORY_COLORS[budgetCategory] || Colors.accent}
                  />
                  <Body size="md">{budgetCategory || "Select category"}</Body>
                </View>
                <Ionicons
                  name={categoryDropdownOpen ? "chevron-up" : "chevron-down"}
                  size={18}
                  color={Colors.text.secondary}
                />
              </TouchableOpacity>

              {/* Dropdown panel with search */}
              {categoryDropdownOpen && (
                <View style={styles.dropdownPanel}>
                  <View style={styles.dropdownSearchRow}>
                    <Ionicons
                      name="search-outline"
                      size={16}
                      color={Colors.text.light}
                    />
                    <TextInput
                      style={styles.dropdownSearchInput}
                      placeholder="Search categories"
                      placeholderTextColor={Colors.text.light}
                      value={categorySearch}
                      onChangeText={setCategorySearch}
                      autoCorrect={false}
                    />
                  </View>
                  <ScrollView
                    style={styles.dropdownList}
                    nestedScrollEnabled
                    keyboardShouldPersistTaps="handled"
                  >
                    {filteredCategories.length === 0 && (
                      <Label
                        color={Colors.text.secondary}
                        style={{ padding: Spacing.md }}
                      >
                        No categories found
                      </Label>
                    )}
                    {filteredCategories.map((cat) => {
                      const iconName =
                        CATEGORY_ICONS[cat.name] || "ellipsis-horizontal-outline";
                      const iconColor = CATEGORY_COLORS[cat.name] || Colors.accent;
                      const isSelected = budgetCategory === cat.name;
                      return (
                        <TouchableOpacity
                          key={cat.id}
                          style={[
                            styles.dropdownItem,
                            isSelected && styles.dropdownItemActive,
                          ]}
                          onPress={() => {
                            setBudgetCategory(cat.name);
                            setBudgetCategoryId(cat.id);
                            setCategoryDropdownOpen(false);
                            setCategorySearch("");
                          }}
                        >
                          <Ionicons name={iconName} size={16} color={iconColor} />
                          <Body
                            size="sm"
                            weight={isSelected ? "semibold" : "regular"}
                          >
                            {cat.name}
                          </Body>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              )}

              <Label
                weight="semibold"
                color={Colors.text.primary}
                style={styles.modalFieldLabel}
              >
                Amount (MWK)
              </Label>
              <TextInput
                style={styles.modalInput}
                placeholder="0.00"
                placeholderTextColor={Colors.text.light}
                keyboardType="decimal-pad"
                value={budgetAmount}
                onChangeText={setBudgetAmount}
              />

              {budgetError ? (
                <View style={styles.errorRow}>
                  <Ionicons
                    name="alert-circle-outline"
                    size={14}
                    color={Colors.status.danger}
                  />
                  <Body size="sm" color={Colors.status.danger}>
                    {budgetError}
                  </Body>
                </View>
              ) : null}

              <TouchableOpacity
                style={styles.modalSaveBtn}
                onPress={handleAddBudget}
              >
                <Body size="md" weight="semibold" color={Colors.text.inverse}>
                  Save Budget
                </Body>
              </TouchableOpacity>
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  headerContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.lg,
  },
  overviewCard: {
    marginHorizontal: Spacing.lg,
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.lg,
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.divider,
    marginBottom: Spacing["2xl"],
  },
  overviewStats: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.xl,
  },
  statItem: {
    flex: 1,
    alignItems: "center",
    gap: 4,
  },
  statIconWrapper: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.accent + "12",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 4,
  },
  statDivider: {
    width: 1,
    height: 50,
    backgroundColor: Colors.divider,
  },
  overallProgressSection: {
    gap: Spacing.sm,
  },
  progressLabelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  progressTrackLg: {
    height: 10,
    backgroundColor: Colors.divider,
    borderRadius: BorderRadius.full,
    overflow: "hidden",
  },
  progressFillLg: {
    height: "100%",
    borderRadius: BorderRadius.full,
  },
  categoriesContainer: {
    paddingHorizontal: Spacing.lg,
  },
  sectionTitle: {
    marginBottom: Spacing.lg,
  },
  card: {
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.lg,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  categoryLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    flex: 1,
  },
  categoryIconBg: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  percentageBadge: {
    paddingVertical: 3,
    paddingHorizontal: 10,
    borderRadius: BorderRadius.full,
  },
  progressTrack: {
    height: 6,
    backgroundColor: Colors.divider,
    borderRadius: BorderRadius.full,
    overflow: "hidden",
    marginBottom: Spacing.sm,
  },
  progressFill: {
    height: "100%",
    borderRadius: BorderRadius.full,
  },
  warningRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  fab: {
    position: "absolute",
    bottom: Spacing["2xl"],
    right: Spacing.lg,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.accent,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
  },
  modalKeyboardView: {
    flex: 1,
    justifyContent: "flex-end",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.35)",
    justifyContent: "flex-end",
  },
  modalCard: {
    backgroundColor: Colors.background,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing["3xl"],
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  modalFieldLabel: {
    marginTop: Spacing.md,
    marginBottom: Spacing.sm,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    color: Colors.text.primary,
  },
  errorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  modalSaveBtn: {
    marginTop: Spacing.xl,
    backgroundColor: Colors.accent,
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.md,
    alignItems: "center",
  },
  // Dropdown styles
  dropdownTrigger: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
  },
  dropdownTriggerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  dropdownPanel: {
    marginTop: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.background,
    overflow: "hidden",
  },
  dropdownSearchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  dropdownSearchInput: {
    flex: 1,
    paddingVertical: Spacing.xs,
    color: Colors.text.primary,
  },
  dropdownList: {
    maxHeight: 180,
  },
  dropdownItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  dropdownItemActive: {
    backgroundColor: Colors.accent + "12",
  },
});