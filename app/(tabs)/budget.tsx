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
  "Food & Dining": "restaurant-outline",
  Transportation: "car-outline",
  Entertainment: "game-controller-outline",
  Utilities: "bulb-outline",
  "Health & Fitness": "fitness-outline",
  Shopping: "bag-outline",
  Other: "ellipsis-horizontal-outline",
};

const CATEGORY_COLORS: Record<string, string> = {
  "Food & Dining": "#FF9800",
  Transportation: "#2196F3",
  Entertainment: "#E91E63",
  Utilities: "#9C27B0",
  "Health & Fitness": "#4CAF50",
  Shopping: "#FF5722",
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
  const [budgetCategory, setBudgetCategory] = useState("Food & Dining");
  const [budgetAmount, setBudgetAmount] = useState("");
  const [budgetError, setBudgetError] = useState("");
  const { user } = useAuth();

  const fetchBudgetsData = async () => {
    if (!user) return;
    
    const { data: budgetData, error: budgetError } = await supabase
      .from("bgtr_budgets")
      .select("*")
      .eq("user_id", user.id);

    if (budgetError) {
      console.error("Error fetching budgets:", budgetError);
      return;
    }

    // June 2026 for now, as in the UI
    const startDate = new Date(2026, 5, 1).toISOString();
    const endDate = new Date(2026, 6, 0, 23, 59, 59).toISOString();

    const { data: txData, error: txError } = await supabase
      .from("bgtr_transactions")
      .select("amount, bgtr_categories(name)")
      .eq("user_id", user.id)
      .eq("type", "expense")
      .gte("transaction_date", startDate)
      .lte("transaction_date", endDate);

    if (txError) {
      console.error("Error fetching transactions for budget:", txError);
      return;
    }

    const spentByCategory: Record<string, number> = {};
    txData?.forEach((tx: any) => {
      const catName = tx.bgtr_categories?.name || "Uncategorized";
      if (!spentByCategory[catName]) spentByCategory[catName] = 0;
      spentByCategory[catName] += tx.amount;
    });

    const formattedBudgets = (budgetData || []).map(b => ({
      id: b.id,
      category: b.category,
      budgeted: b.budgeted,
      spent: spentByCategory[b.category] || 0,
    }));

    setBudgets(formattedBudgets);
  };

  useEffect(() => {
    fetchBudgetsData();
  }, [user]);

  const handleAddBudget = async () => {
    const amountValue = parseFloat(budgetAmount);
    if (!budgetAmount.trim() || isNaN(amountValue) || amountValue <= 0) {
      setBudgetError("Please enter a valid amount.");
      return;
    }
    if (!user) return;

    const { error } = await supabase.from("bgtr_budgets").insert({
      user_id: user.id,
      category: budgetCategory,
      budgeted: amountValue,
    });

    if (error) {
      console.error("Error adding budget:", error);
      setBudgetError("Failed to add budget. Check if table exists.");
      return;
    }

    await fetchBudgetsData();
    setAddBudgetVisible(false);
    setBudgetAmount("");
    setBudgetCategory("Food & Dining");
    setBudgetError("");
  };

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
          <Pressable style={styles.modalOverlay} onPress={() => setAddBudgetVisible(false)}>
            <Pressable style={styles.modalCard} onPress={() => {}}>
              <View style={styles.modalHeader}>
                <Heading size="md" weight="semibold">
                  New Budget
                </Heading>
                <TouchableOpacity onPress={() => setAddBudgetVisible(false)}>
                  <Ionicons name="close" size={24} color={Colors.text.primary} />
                </TouchableOpacity>
              </View>

              <Label weight="semibold" color={Colors.text.primary} style={styles.modalFieldLabel}>
                Category
              </Label>
              <View style={styles.typeRow}>
                {Object.keys(CATEGORY_ICONS).map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    style={[
                      styles.typeBtn,
                      budgetCategory === cat && styles.typeBtnActive,
                    ]}
                    onPress={() => setBudgetCategory(cat)}
                  >
                    <Body
                      size="sm"
                      weight="semibold"
                      color={budgetCategory === cat ? Colors.text.inverse : Colors.text.primary}
                    >
                      {cat}
                    </Body>
                  </TouchableOpacity>
                ))}
              </View>

              <Label weight="semibold" color={Colors.text.primary} style={styles.modalFieldLabel}>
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

              <TouchableOpacity style={styles.modalSaveBtn} onPress={handleAddBudget}>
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
  typeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  typeBtn: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
  },
  typeBtnActive: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accent,
  },
});
