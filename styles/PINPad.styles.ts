import { Dimensions, StyleSheet } from "react-native";
import { BorderRadius, Colors, Spacing, Typography } from "@/constants/theme";

const { width } = Dimensions.get("window");
const BUTTON_SIZE = (width - Spacing.lg * 2 - Spacing.md * 2) / 3;

export const pinPadStyles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.lg,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: Spacing.md,
    gap: Spacing.md,
  },
  button: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE * 0.7,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.surface,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: Colors.border,
  },
  buttonText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: Typography.sizes["2xl"],
    color: Colors.text.primary,
  },
  bottomRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: Spacing.md,
  },
  emptyButton: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE * 0.7,
  },
});
