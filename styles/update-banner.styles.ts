import { StyleSheet } from "react-native";
import { BorderRadius, Colors, Shadows, Spacing } from "@/constants/theme";

export const styles = StyleSheet.create({
  container: {
    position: "absolute",
    left: Spacing.lg,
    right: Spacing.lg,
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.lg,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    zIndex: 1000,
    ...Shadows.md,
  },
  textGroup: {
    flex: 1,
    gap: 2,
  },
  title: {
    color: Colors.text.inverse,
  },
  message: {
    color: Colors.text.inverse,
  },
  button: {
    backgroundColor: Colors.accent,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
});
