import { Body, Heading, Label } from "@/components/Text";
import { BorderRadius, Colors, Shadows, Spacing } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type IoniconsName = React.ComponentProps<typeof Ionicons>["name"];
type SavingsGoal = {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline: string;
  icon: string;
};

type Investment = {
  id: string;
  name: string;
  amount: number;
  type: string;
  date: string;
};

const GOAL_ICONS: Record<string, IoniconsName> = {
  "Emergency Fund": "shield-checkmark-outline",
  Vacation: "airplane-outline",
  "New Laptop": "laptop-outline",
  "Car Down Payment": "car-outline",
};

const INVESTMENT_TYPE_COLORS: Record<string, string> = {
  Stock: Colors.status.success,
  Bond: "#2196F3",
  Crypto: "#FF9800",
  Other: Colors.text.secondary,
};

const INVESTMENT_TYPE_ICONS: Record<string, IoniconsName> = {
  Stock: "trending-up",
  Bond: "ribbon-outline",
  Crypto: "logo-bitcoin",
  Other: "briefcase-outline",
};

interface SavingsGoalCardProps {
  goal: SavingsGoal;
}

const SavingsGoalCard = ({ goal }: SavingsGoalCardProps) => {
  const percentage =
    goal.targetAmount > 0
      ? Math.min((goal.currentAmount / goal.targetAmount) * 100, 100)
      : 0;
  const iconName = (GOAL_ICONS[goal.name] || goal.icon || "star-outline") as IoniconsName;

  return (
    <View style={styles.goalCard}>
      <View style={styles.goalHeader}>
        <View style={styles.goalTitleRow}>
          <View style={styles.goalIconBg}>
            <Ionicons name={iconName} size={22} color={Colors.accent} />
          </View>
          <View style={styles.goalTitleText}>
            <Body size="md" weight="semibold">
              {goal.name}
            </Body>
            <Label color={Colors.text.secondary}>Due {goal.deadline}</Label>
          </View>
        </View>
        <View style={styles.percentageCircle}>
          <Body size="sm" weight="semibold" color={Colors.accent}>
            {percentage.toFixed(0)}%
          </Body>
        </View>
      </View>

      {/* Progress bar */}
      <View style={styles.goalProgressTrack}>
        <View
          style={[styles.goalProgressFill, { width: `${percentage}%` as any }]}
        />
      </View>

      {/* Amounts */}
      <View style={styles.goalAmountRow}>
        <View>
          <Label color={Colors.text.secondary}>Saved</Label>
          <Body size="md" weight="semibold" color={Colors.accent}>
            MWK {goal.currentAmount.toLocaleString()}
          </Body>
        </View>
        <View style={styles.goalAmountRight}>
          <Label color={Colors.text.secondary}>Target</Label>
          <Body size="md" weight="semibold">
            MWK {goal.targetAmount.toLocaleString()}
          </Body>
        </View>
      </View>
    </View>
  );
};

export default function SavingsScreen() {
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>([]);
  const [investments] = useState<Investment[]>([]);

  const [addGoalVisible, setAddGoalVisible] = useState(false);
  const [goalName, setGoalName] = useState("");
  const [goalTarget, setGoalTarget] = useState("");
  const [goalDeadline, setGoalDeadline] = useState("");
  const [goalError, setGoalError] = useState("");

  const totalSaved = savingsGoals.reduce((s, g) => s + g.currentAmount, 0);
  const totalInvested = investments.reduce((s, i) => s + i.amount, 0);

  const resetGoalForm = () => {
    setGoalName("");
    setGoalTarget("");
    setGoalDeadline("");
    setGoalError("");
  };

  const handleCloseModal = () => {
    setAddGoalVisible(false);
    resetGoalForm();
  };

  const handleAddGoal = () => {
    if (!goalName.trim()) {
      setGoalError("Please enter a goal name.");
      return;
    }

    const targetValue = parseFloat(goalTarget);
    if (!goalTarget.trim() || isNaN(targetValue) || targetValue <= 0) {
      setGoalError("Please enter a valid target amount.");
      return;
    }

    if (!goalDeadline.trim()) {
      setGoalError("Please enter a deadline.");
      return;
    }

    const newGoal: SavingsGoal = {
      id: `${Date.now()}`,
      name: goalName.trim(),
      targetAmount: targetValue,
      currentAmount: 0,
      deadline: goalDeadline.trim(),
      icon: "star-outline",
    };

    setSavingsGoals((prev) => [newGoal, ...prev]);
    // TODO: persist to Supabase (bgtr_savings_goals) here, then refresh from server
    handleCloseModal();
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.headerContainer}>
          <Heading size="lg" weight="semibold">
            Savings & Investments
          </Heading>
        </View>

        {/* Overview */}
        <View style={[styles.overviewCard, Shadows.md]}>
          <View style={styles.overviewRow}>
            <View style={styles.overviewItem}>
              <View style={styles.overviewIcon}>
                <Ionicons name="wallet" size={18} color={Colors.accent} />
              </View>
              <Label color={Colors.text.secondary}>Total Saved</Label>
              <Body size="lg" weight="semibold" color={Colors.accent}>
                MWK {totalSaved.toLocaleString()}
              </Body>
            </View>
            <View style={styles.overviewDivider} />
            <View style={styles.overviewItem}>
              <View
                style={[
                  styles.overviewIcon,
                  { backgroundColor: "#8B5CF6" + "15" },
                ]}
              >
                <Ionicons name="trending-up" size={18} color="#8B5CF6" />
              </View>
              <Label color={Colors.text.secondary}>Invested</Label>
              <Body size="lg" weight="semibold" color="#8B5CF6">
                MWK {totalInvested.toLocaleString()}
              </Body>
            </View>
          </View>
        </View>

        {/* Savings Goals */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Heading size="md" weight="semibold">
              Savings Goals
            </Heading>
            <TouchableOpacity
              style={styles.addGoalBtn}
              onPress={() => setAddGoalVisible(true)}
            >
              <Ionicons
                name="add-circle-outline"
                size={18}
                color={Colors.accent}
              />
              <Label color={Colors.accent} weight="semibold">
                {" "}
                Add Goal
              </Label>
            </TouchableOpacity>
          </View>

          {savingsGoals.map((goal) => (
            <SavingsGoalCard key={goal.id} goal={goal} />
          ))}
          {savingsGoals.length === 0 && (
            <View style={{ padding: Spacing.lg, alignItems: "center" }}>
              <Label color={Colors.text.secondary}>
                No savings goals set up yet.
              </Label>
            </View>
          )}
        </View>

        {/* Investments */}
        <View style={styles.section}>
          <Heading size="md" weight="semibold" style={styles.sectionTitle}>
            Investments
          </Heading>

          <View style={styles.investmentsList}>
            {investments.map((investment, index) => {
              const typeColor =
                INVESTMENT_TYPE_COLORS[investment.type] ||
                Colors.text.secondary;
              const typeIcon =
                INVESTMENT_TYPE_ICONS[investment.type] || "briefcase-outline";
              const isLast = index === investments.length - 1;

              return (
                <View
                  key={investment.id}
                  style={[
                    styles.investmentItem,
                    !isLast && styles.investmentItemBorder,
                  ]}
                >
                  <View
                    style={[
                      styles.investmentIcon,
                      { backgroundColor: typeColor + "15" },
                    ]}
                  >
                    <Ionicons name={typeIcon} size={20} color={typeColor} />
                  </View>
                  <View style={styles.investmentContent}>
                    <Body size="md" weight="semibold">
                      {investment.name}
                    </Body>
                    <Label color={Colors.text.secondary}>
                      {investment.date}
                    </Label>
                  </View>
                  <View style={styles.investmentRight}>
                    <Body size="md" weight="semibold">
                      MWK {investment.amount.toLocaleString()}
                    </Body>
                    <View
                      style={[
                        styles.typeBadge,
                        { backgroundColor: typeColor + "15" },
                      ]}
                    >
                      <Label color={typeColor} weight="semibold">
                        {investment.type}
                      </Label>
                    </View>
                  </View>
                </View>
              );
            })}
            {investments.length === 0 && (
              <View style={{ padding: Spacing.lg, alignItems: "center" }}>
                <Label color={Colors.text.secondary}>
                  No investments recorded yet.
                </Label>
              </View>
            )}
          </View>
        </View>

        <View style={{ height: Spacing["3xl"] }} />
      </ScrollView>

      {/* Add Goal Modal */}
      <Modal
        visible={addGoalVisible}
        transparent
        animationType="slide"
        onRequestClose={handleCloseModal}
      >
        <KeyboardAvoidingView
          style={styles.modalKeyboardView}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <Pressable style={styles.modalOverlay} onPress={handleCloseModal}>
            <Pressable style={styles.modalCard} onPress={() => {}}>
              <View style={styles.modalHeader}>
                <Heading size="md" weight="semibold">
                  New Savings Goal
                </Heading>
                <TouchableOpacity onPress={handleCloseModal}>
                  <Ionicons name="close" size={24} color={Colors.text.primary} />
                </TouchableOpacity>
              </View>

              <Label weight="semibold" color={Colors.text.primary} style={styles.modalFieldLabel}>
                Goal name
              </Label>
              <TextInput
                style={styles.modalInput}
                placeholder="e.g. Emergency Fund"
                placeholderTextColor={Colors.text.light}
                value={goalName}
                onChangeText={setGoalName}
              />

              <Label weight="semibold" color={Colors.text.primary} style={styles.modalFieldLabel}>
                Target amount (MWK)
              </Label>
              <TextInput
                style={styles.modalInput}
                placeholder="0.00"
                placeholderTextColor={Colors.text.light}
                keyboardType="decimal-pad"
                value={goalTarget}
                onChangeText={setGoalTarget}
              />

              <Label weight="semibold" color={Colors.text.primary} style={styles.modalFieldLabel}>
                Deadline
              </Label>
              <TextInput
                style={styles.modalInput}
                placeholder="e.g. Dec 2026"
                placeholderTextColor={Colors.text.light}
                value={goalDeadline}
                onChangeText={setGoalDeadline}
              />

              {goalError ? (
                <View style={styles.goalErrorRow}>
                  <Ionicons
                    name="alert-circle-outline"
                    size={14}
                    color={Colors.status.danger}
                  />
                  <Body size="sm" color={Colors.status.danger}>
                    {goalError}
                  </Body>
                </View>
              ) : null}

              <TouchableOpacity style={styles.modalSaveBtn} onPress={handleAddGoal}>
                <Body size="md" weight="semibold" color={Colors.text.inverse}>
                  Save Goal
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
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.sm,
  },
  overviewCard: {
    marginHorizontal: Spacing.lg,
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.xl,
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.divider,
    marginBottom: Spacing["2xl"],
  },
  overviewRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
  },
  overviewItem: {
    alignItems: "center",
    gap: 4,
  },
  overviewIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Colors.accent + "15",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 4,
  },
  overviewDivider: {
    width: 1,
    height: 60,
    backgroundColor: Colors.divider,
  },
  section: {
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing["2xl"],
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    marginBottom: Spacing.lg,
  },
  addGoalBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.pill,
    borderWidth: 1,
    borderColor: Colors.accent,
  },
  goalCard: {
    padding: Spacing.lg,
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.divider,
  },
  goalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  goalTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    flex: 1,
  },
  goalIconBg: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Colors.accent + "15",
    justifyContent: "center",
    alignItems: "center",
  },
  goalTitleText: {
    flex: 1,
  },
  percentageCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: Colors.accent,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: Colors.accent + "08",
  },
  goalProgressTrack: {
    height: 6,
    backgroundColor: Colors.divider,
    borderRadius: BorderRadius.full,
    overflow: "hidden",
    marginBottom: Spacing.md,
  },
  goalProgressFill: {
    height: "100%",
    backgroundColor: Colors.accent,
    borderRadius: BorderRadius.full,
  },
  goalAmountRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  goalAmountRight: {
    alignItems: "flex-end",
  },
  investmentsList: {
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.divider,
    overflow: "hidden",
  },
  investmentItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.lg,
    gap: Spacing.md,
  },
  investmentItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  investmentIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  investmentContent: {
    flex: 1,
  },
  investmentRight: {
    alignItems: "flex-end",
    gap: 4,
  },
  typeBadge: {
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: BorderRadius.full,
  },

  // Add Goal modal styles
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
  goalErrorRow: {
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
});