import { StyleSheet } from "react-native";
import { Typography } from "@/constants/theme";

export const textStyles = StyleSheet.create({
  sm: {
    fontSize: Typography.sizes.sm,
    lineHeight: Typography.sizes.sm * 1.4,
  },
  md: {
    fontSize: Typography.sizes.base,
    lineHeight: Typography.sizes.base * 1.5,
  },
  lg: {
    fontSize: Typography.sizes.lg,
    lineHeight: Typography.sizes.lg * 1.5,
  },
  xl: {
    fontSize: Typography.sizes["2xl"],
    lineHeight: Typography.sizes["2xl"] * 1.4,
  },
  label: {
    fontSize: Typography.sizes.sm,
    lineHeight: Typography.sizes.sm * 1.4,
  },
});
