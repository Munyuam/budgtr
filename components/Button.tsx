import { BorderRadius, Colors, Spacing, Typography } from "@/constants/theme";
import { StyleSheet, Text, TouchableOpacity, ViewStyle } from "react-native";

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "ghost";
  size?: "sm" | "md" | "lg";
  style?: ViewStyle;
  disabled?: boolean;
}

export const Button = ({
  label,
  onPress,
  variant = "primary",
  size = "md",
  style,
  disabled = false,
}: ButtonProps) => {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      style={[
        styles.base,
        styles[`${variant}_${size}`],
        disabled && styles.disabled,
        style,
      ]}
    >
      <Text
        style={[
          styles.text,
          variant === "primary" && styles.primaryText,
          variant === "secondary" && styles.secondaryText,
          variant === "ghost" && styles.ghostText,
          size === "sm" && styles.smallText,
          size === "lg" && styles.largeText,
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  base: {
    borderRadius: BorderRadius.pill,
    justifyContent: "center",
    alignItems: "center",
  },
  // Primary variants
  primary_sm: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    backgroundColor: Colors.accent,
  },
  primary_md: {
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xl,
    backgroundColor: Colors.accent,
  },
  primary_lg: {
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing["2xl"],
    backgroundColor: Colors.accent,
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
    color: Colors.primary,
    fontSize: Typography.sizes.base,
  },
  secondaryText: {
    color: Colors.text.primary,
    fontSize: Typography.sizes.base,
  },
  ghostText: {
    color: Colors.accent,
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
