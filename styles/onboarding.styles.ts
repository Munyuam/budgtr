import { StyleSheet } from "react-native";
import { Colors, Spacing, Typography } from "@/constants/theme";

export const onboardingStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    justifyContent: "space-between",
  },
  slideContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: Spacing["2xl"],
  },
  iconWrapper: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: Colors.primary + "15",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: Spacing["3xl"],
  },
  title: {
    marginBottom: Spacing.lg,
    textAlign: "center",
    fontSize: 28,
    lineHeight: 36,
  },
  subtitle: {
    textAlign: "center",
    lineHeight: Typography.sizes.base * 1.7,
  },
  dotsContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing["3xl"],
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  buttonContainer: {
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  fullButton: {
    width: "100%",
  },
});
