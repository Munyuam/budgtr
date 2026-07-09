import { BorderRadius, Colors, Spacing } from "@/constants/theme";
import { SavingsGoal } from "@/data/types";
import { StyleSheet, View } from "react-native";
import { Body, Heading, Label } from "./Text";

interface SavingsGoalCardProps {
  goal: SavingsGoal;
}

export const SavingsGoalCard = ({ goal }: SavingsGoalCardProps) => {
  const percentage = Math.min(
    (goal.currentAmount / goal.targetAmount) * 100,
    100,
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.titleContainer}>
          <Body size="lg">{goal.icon}</Body>
          <View>
            <Heading size="md">{goal.name}</Heading>
            <Label>Due {goal.deadline}</Label>
          </View>
        </View>
      </View>

      <View style={styles.progressRingContainer}>
        <View
          style={[
            styles.progressRing,
            {
              borderTopColor: Colors.accent,
              borderRightColor: Colors.accent,
              borderBottomColor: Colors.accent,
              borderLeftColor: Colors.divider,
            },
          ]}
        />
        <View style={styles.progressText}>
          <Body size="sm" weight="semibold" color={Colors.accent}>
            {percentage.toFixed(0)}%
          </Body>
        </View>
      </View>

      <View style={styles.amountRow}>
        <View>
          <Label color={Colors.text.secondary}>Current</Label>
          <Heading size="md">MWK {goal.currentAmount.toLocaleString()}</Heading>
        </View>
        <View>
          <Label color={Colors.text.secondary}>Target</Label>
          <Heading size="md">MWK {goal.targetAmount.toLocaleString()}</Heading>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.lg,
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.divider,
    marginBottom: Spacing.md,
  },
  header: {
    marginBottom: Spacing.lg,
  },
  titleContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  progressRingContainer: {
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  progressRing: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 6,
  },
  progressText: {
    position: "absolute",
    justifyContent: "center",
    alignItems: "center",
    width: 80,
    height: 80,
  },
  amountRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
});
