import { SavingsGoal } from "@/data/types";
import { View } from "react-native";
import { Body, Heading, Label } from "./Text";
import { Colors } from "@/constants/theme";
import { savingsGoalCardStyles as styles } from "@/styles/SavingsGoalCard.styles";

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
              borderTopColor: Colors.primary,
              borderRightColor: Colors.primary,
              borderBottomColor: Colors.primary,
              borderLeftColor: Colors.divider,
            },
          ]}
        />
        <View style={styles.progressText}>
          <Body size="sm" weight="semibold" color={Colors.primary}>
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
