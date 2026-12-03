import { StyleSheet, Platform } from "react-native";
import { Colors, Spacing, BorderRadius, Shadows } from "@/constants/theme";

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  headerContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.lg,
  },
  avatarContainer: {
    padding: 2,
  },
  balanceCard: {
    marginHorizontal: Spacing.lg,
    paddingVertical: Spacing["2xl"],
    paddingHorizontal: Spacing["2xl"],
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.xl,
    marginBottom: Spacing["2xl"],
  },
  balanceCardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  balanceBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.status.success + "20",
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: BorderRadius.full,
  },
  balanceAmount: {
    fontFamily: "Inter_700Bold",
    fontSize: 34,
    color: Colors.text.inverse,
    letterSpacing: -0.5,
    marginBottom: Spacing.xl,
  },
  dividerLine: {
    height: 1,
    backgroundColor: "rgba(255,255,255,0.12)",
    marginBottom: Spacing.xl,
  },
  incomeExpenseRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  incomeStat: {
    flex: 1,
  },
  expenseStat: {
    flex: 1,
    alignItems: "flex-end",
  },
  statIconRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginBottom: 4,
  },
  statDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statDivider: {
    width: 1,
    height: 44,
    backgroundColor: "rgba(255,255,255,0.15)",
  },
  section: {
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing["2xl"],
  },
  quickActionsContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: Spacing.sm,
  },
  quickAction: {
    flex: 1,
    alignItems: "center",
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.sm,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.sm,
  },
  quickActionIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  quickActionLabel: {
    fontSize: 11,
    textAlign: "center",
  },
  analysisCard: {
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: "hidden",
  },
  analysisBackground: {
    width: "100%",
  },
  analysisImageStyle: {
    borderRadius: BorderRadius.sm,
  },
  analysisOverlay: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.lg,
    backgroundColor: "rgba(0,0,0,0.45)",
  },
  analysisIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: "rgba(255,255,255,0.15)",
    justifyContent: "center",
    alignItems: "center",
  },
  analysisTextWrap: {
    flex: 1,
    gap: 2,
  },
  transactionsContainer: {
    paddingHorizontal: Spacing.lg,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  transactionsList: {
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.divider,
    overflow: "hidden",
    backgroundColor: Colors.background,
  },
  menuOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
  },
  menuContainer: {
    position: "absolute",
    top: 60,
    right: Spacing.lg,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.sm,
    minWidth: 180,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.md,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
  menuDivider: {
    height: 1,
    backgroundColor: Colors.divider,
    marginHorizontal: Spacing.sm,
  },
});