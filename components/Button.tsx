import { BorderRadius, Colors, Spacing, Typography } from "@/constants/theme";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, ViewStyle } from "react-native";
import { buttonStyles as styles } from "@/styles/Button.styles";

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "ghost";
  size?: "sm" | "md" | "lg";
  style?: ViewStyle;
  disabled?: boolean;
  isLoading?: boolean;
}

export const Button = ({
  label,
  onPress,
  variant = "primary",
  size = "md",
  style,
  disabled = false,
  isLoading = false,
}: ButtonProps) => {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || isLoading}
      style={[
        styles.base,
        styles[`${variant}_${size}`],
        (disabled || isLoading) && styles.disabled,
        style,
      ]}
    >
      {isLoading ? (
        <ActivityIndicator color={variant === "primary" ? Colors.primary : Colors.primary} />
      ) : (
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
      )}
    </TouchableOpacity>
  );
};

