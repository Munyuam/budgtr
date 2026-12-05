import { StyleSheet } from "react-native";
import { Colors, Spacing } from "@/constants/theme";

export const transactionDateFieldStyles = StyleSheet.create({
  container: {
    gap: Spacing.sm,
  },
  input: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.sm,
  },
  doneButton: {
    alignSelf: "flex-end",
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm,
  },
});
