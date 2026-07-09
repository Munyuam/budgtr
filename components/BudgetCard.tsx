import { BorderRadius, Colors, Spacing } from "@/constants/theme";
import { Budget } from "@/data/types";
import { StyleSheet, View } from "react-native";
import { Body, Heading, Label } from "./Text";

interface BudgetCardProps {
  budget: Budget;
}

export const BudgetCard = ({ budget }: BudgetCardProps) => {
  const percentage = Math.min((budget.spent / budget.budgeted) * 100, 100);
  const isWarning = percentage >= 80;
  const trackColor = isWarning ? Colors.status.warning : Colors.accent;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.category}>
          <Body size="lg">{budget.icon}</Body>
          <Heading size="md">{budget.category}</Heading>
        </View>
        <Body size="sm" color={Colors.text.secondary}>
          {percentage.toFixed(0)}%
        </Body>
      </View>

      <View style={styles.progressContainer}>
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${percentage}%`,
                backgroundColor: trackColor,
              },
            ]}
          />
        </View>
      </View>

      <Label>
        MWK {budget.spent.toLocaleString()} of MWK{" "}
        {budget.budgeted.toLocaleString()}
      </Label>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.lg,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.md,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  category: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  progressContainer: {
    marginBottom: Spacing.sm,
  },
  progressTrack: {
    height: 6,
    backgroundColor: Colors.divider,
    borderRadius: BorderRadius.full,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: BorderRadius.full,
  },
});
