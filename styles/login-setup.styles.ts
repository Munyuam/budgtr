import { StyleSheet } from "react-native";
import { BorderRadius, Colors, Spacing } from "@/constants/theme";

export const pinSetupStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: Spacing["3xl"],
  },
  titleContainer: {
    alignItems: "center",
    marginBottom: Spacing["2xl"],
    marginTop: 60,
  },
  backButton: {
    position: "absolute",
    left: Spacing.lg,
    top: 0,
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: Colors.surface,
  },
  lockIcon: {
    marginBottom: Spacing.lg,
  },
  subtitle: {
    fontSize: 16,
    textAlign: "center",
  },
  formSection: {
    paddingHorizontal: Spacing["2xl"],
    marginBottom: Spacing["2xl"],
  },
  fieldLabel: {
    marginBottom: Spacing.sm,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    marginBottom: Spacing.lg,
    color: Colors.text.primary,
    fontFamily: "Inter_400Regular",
  },
  helperText: {
    textAlign: "center",
    marginBottom: Spacing.md,
    paddingHorizontal: Spacing["2xl"],
  },
  pinSection: {
    paddingHorizontal: Spacing["2xl"],
    marginBottom: Spacing.lg,
    marginTop: -25,
  },
  errorContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    backgroundColor: Colors.status.danger + "10",
    marginHorizontal: Spacing["2xl"],
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.lg,
  },
  errorText: {
    flex: 1,
  },
  footer: {
    paddingHorizontal: Spacing["2xl"],
    paddingVertical: Spacing.xl,
    alignItems: "center",
    marginBottom: 20,
  },
  createButton: {
    width: "100%",
    backgroundColor: Colors.text.primary,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: "center",
  },
});
