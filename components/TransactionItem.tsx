import { BorderRadius, Colors, Spacing } from "@/constants/theme";
import { Transaction } from "@/data/types";
import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Body, Label } from "./Text";

type IoniconsName = React.ComponentProps<typeof Ionicons>["name"];

const CATEGORY_ICONS: Record<string, IoniconsName> = {
  "Income": "arrow-down-circle",
  "Food & Dining": "restaurant-outline",
  "Transportation": "car-outline",
  "Entertainment": "game-controller-outline",
  "Utilities": "bulb-outline",
  "Health & Fitness": "fitness-outline",
  "Shopping": "bag-outline",
  "Education": "school-outline",
};

const LABEL_ICONS: Record<string, IoniconsName> = {
  "Salary": "briefcase",
  "Grocery Store": "cart-outline",
  "Electricity Bill": "flash-outline",
  "Restaurant": "restaurant-outline",
  "Freelance Project": "laptop-outline",
  "Gym Membership": "barbell-outline",
  "Internet Bill": "wifi-outline",
  "Movie Tickets": "film-outline",
};

function getIcon(label: string, category: string): IoniconsName {
  return LABEL_ICONS[label] || CATEGORY_ICONS[category] || "ellipsis-horizontal-circle-outline";
}

interface TransactionItemProps {
  transaction: Transaction;
  onPress?: () => void;
}

export const TransactionItem = ({
  transaction,
  onPress,
}: TransactionItemProps) => {
  const amountColor =
    transaction.type === "income" ? Colors.status.success : Colors.status.danger;
  const amountPrefix = transaction.type === "income" ? "+" : "-";
  const iconName = getIcon(transaction.label, transaction.category);

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  };

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View
        style={[
          styles.icon,
          { backgroundColor: transaction.color + "18" },
        ]}
      >
        <Ionicons name={iconName} size={22} color={transaction.color} />
      </View>

      <View style={styles.content}>
        <Body size="md" weight="semibold" color={Colors.text.primary}>
          {transaction.label}
        </Body>
        <Label color={Colors.text.secondary}>{transaction.category}</Label>
      </View>

      <View style={styles.amountContainer}>
        <Body size="md" weight="semibold" color={amountColor}>
          {amountPrefix}MWK {transaction.amount.toLocaleString()}
        </Body>
        <Label color={Colors.text.light}>{formatDate(transaction.transaction_date)}</Label>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
    backgroundColor: Colors.background,
  },
  icon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    marginRight: Spacing.md,
  },
  content: {
    flex: 1,
  },
  amountContainer: {
    alignItems: "flex-end",
  },
});
