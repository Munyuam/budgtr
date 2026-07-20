import { StyleSheet } from "react-native";
import { BorderRadius, Colors, Spacing } from "@/constants/theme";

export const savingsGoalCardStyles = StyleSheet.create({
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
