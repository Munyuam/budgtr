import { StyleSheet } from "react-native";
import { BorderRadius, Colors, Spacing, Typography } from "@/constants/theme";

export const buttonStyles = StyleSheet.create({
  base: {
    borderRadius: BorderRadius.pill,
    justifyContent: "center",
    alignItems: "center",
  },
  // Primary variants
  primary_sm: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    backgroundColor: Colors.primary,
  },
  primary_md: {
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xl,
    backgroundColor: Colors.primary,
  },
  primary_lg: {
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing["2xl"],
    backgroundColor: Colors.primary,
  },
  // Secondary variants
  secondary_sm: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.divider,
  },
  secondary_md: {
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xl,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.divider,
  },
  secondary_lg: {
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing["2xl"],
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.divider,
  },
  // Ghost variants
  ghost_sm: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
  },
  ghost_md: {
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xl,
  },
  ghost_lg: {
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing["2xl"],
  },
  // Text styles
  text: {
    fontFamily: "Inter_600SemiBold",
  },
  primaryText: {
    color: Colors.text.inverse,
    fontSize: Typography.sizes.base,
  },
  secondaryText: {
    color: Colors.text.primary,
    fontSize: Typography.sizes.base,
  },
  ghostText: {
    color: Colors.primary,
    fontSize: Typography.sizes.base,
  },
  smallText: {
    fontSize: Typography.sizes.sm,
  },
  largeText: {
    fontSize: Typography.sizes.lg,
  },
  disabled: {
    opacity: 0.5,
  },
});
