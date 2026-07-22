import { BorderRadius, Colors, Spacing } from "@/constants/theme";
import { Budget } from "@/data/types";
import { View } from "react-native";
import { Body, Heading, Label } from "./Text";
import { Colors } from "@/constants/theme";
import { budgetCardStyles as styles } from "@/styles/BudgetCard.styles";

interface BudgetCardProps {
  budget: Budget;
}

export const BudgetCard = ({ budget }: BudgetCardProps) => {
  const percentage = Math.min((budget.spent / budget.budgeted) * 100, 100);
  const isWarning = percentage >= 80;
  const trackColor = isWarning ? Colors.status.warning : Colors.primary;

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
