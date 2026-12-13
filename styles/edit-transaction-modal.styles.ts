import { StyleSheet } from "react-native";
import { Colors, Spacing, BorderRadius, Shadows } from "@/constants/theme";

export const editTransactionModalStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(211, 211, 211, 0.9)",
  },
  keyboardView: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: Spacing.lg,
  },
  card: {
    width: "100%",
    maxWidth: 440,
    maxHeight: "90%",
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    ...Shadows.lg,
  },
  scrollContent: {
    padding: Spacing["2xl"],
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.md,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.background,
  },
  lockCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    backgroundColor: Colors.primary + "12",
    marginTop: Spacing.lg,
  },
  title: {
    textAlign: "center",
    marginTop: Spacing.md,
  },
  message: {
    textAlign: "center",
    marginTop: Spacing.xs,
  },
  passkeyInput: {
    marginTop: Spacing.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    fontSize: 22,
    letterSpacing: 8,
    textAlign: "center",
    color: Colors.text.primary,
    fontFamily: "Inter_600SemiBold",
  },
  passkeyInputDisabled: {
    opacity: 0.5,
  },
  errorRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.xs,
    marginTop: Spacing.sm,
  },
  fieldGroup: {
    marginTop: Spacing.md,
    gap: Spacing.xs,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    fontSize: 16,
    color: Colors.text.primary,
    fontFamily: "Inter_400Regular",
  },
  noteInput: {
    minHeight: 88,
    textAlignVertical: "top",
  },
  typeBadge: {
    alignSelf: "flex-start",
    marginTop: Spacing.xs,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.pill,
  },
  actions: {
    flexDirection: "row",
    gap: Spacing.sm,
    marginTop: Spacing.xl,
  },
  button: {
    flex: 1,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.md,
  },
  cancelButton: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  primaryButton: {
    backgroundColor: Colors.primary,
  },
  accountDropdownTrigger: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  accountDropdownPanel: {
    marginTop: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.background,
    overflow: "hidden",
  },
  accountDropdownList: {
    maxHeight: 160,
  },
  accountDropdownItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  accountDropdownItemActive: {
    backgroundColor: Colors.primary + "12",
  },
  accountDropdownEmpty: {
    padding: Spacing.md,
  },
});
