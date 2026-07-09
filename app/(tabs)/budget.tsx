import { Body, Heading, Label } from "@/components/Text";
import { BorderRadius, Colors, Shadows, Spacing } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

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
  const [budgets] = useState<any[]>([]);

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
});
