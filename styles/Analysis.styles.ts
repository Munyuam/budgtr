import { StyleSheet } from "react-native";
import {
  BorderRadius,
  Colors,
  Shadows,
  Spacing,
} from "@/constants/theme";

export const AnalysisStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing["4xl"],
    gap: Spacing.lg,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.md,
  },
  liveBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.pill,
    backgroundColor: Colors.status.success + "12",
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.status.success,
  },
  card: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.divider,
    backgroundColor: Colors.surface,
    ...Shadows.sm,
  },
  donutWrap: {
    alignItems: "center",
    gap: Spacing.lg,
    marginTop: Spacing.lg,
  },
  legend: {
    width: "100%",
    gap: Spacing.sm,
  },
  legendRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendLabel: {
    flex: 1,
  },
  breakdownRow: {
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  breakdownHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.md,
  },
  breakdownLabel: {
    flex: 1,
  },
  progressTrack: {
    height: 10,
    borderRadius: 5,
    overflow: "hidden",
    backgroundColor: Colors.divider,
  },
  progressFill: {
    height: "100%",
    borderRadius: 5,
  },
  miniEmpty: {
    paddingVertical: Spacing.lg,
    alignItems: "center",
  },
  emptyCard: {
    alignItems: "center",
    gap: Spacing.md,
    padding: Spacing["2xl"],
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.divider,
    backgroundColor: Colors.surface,
    ...Shadows.sm,
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.primary + "10",
  },
  emptyButton: {
    marginTop: Spacing.sm,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xl,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.primary,
  },
  loadingContainer: {
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing["4xl"],
  },
});
