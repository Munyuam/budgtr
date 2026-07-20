import { StyleSheet } from "react-native";
import { BorderRadius, Colors, Spacing, Typography } from "@/constants/theme";


export const AnalysisStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: Spacing.xl,
  },
  title: {
    marginTop: Spacing.lg,
  },
  message: {
    marginTop: Spacing.sm,
    textAlign: "center",
    maxWidth: 280,
  },
});

