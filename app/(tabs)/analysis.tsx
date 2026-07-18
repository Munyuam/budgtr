import { Body, Heading, Label } from "@/components/Text";
import { BorderRadius, Colors, Shadows, Spacing } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";

type CategorySlice = {
  label: string;
  amount: number;
  color: string;
  icon: React.ComponentProps<typeof Ionicons>["name"];
};

// Dummy data — replace with a real aggregation of bgtr_transactions grouped by bgtr_categories
const DUMMY_DATA: CategorySlice[] = [
  { label: "Food", amount: 45000, color: "#E8B84B", icon: "restaurant-outline" },

  { label: "Rent", amount: 80000, color: "#1A1B2E", icon: "home-outline" },
  
  { label: "Transport", amount: 25000, color: "#2196F3", icon: "car-outline" },
  { label: "Utilities", amount: 15000, color: "#8B5CF6", icon: "flash-outline" },
  { label: "Entertainment", amount: 10000, color: "#FF9800", icon: "film-outline" },
];

const SIZE = 260;
const CENTER = SIZE / 2;
const RADIUS = 100;
const EXPLODE_OFFSET = 12; // how far a tapped slice "pops out"

// Converts polar coordinates (angle in degrees) to x/y cartesian coordinates
function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const angleRad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(angleRad),
    y: cy + r * Math.sin(angleRad),
  };
}

// Builds an SVG path string for a pie wedge between startAngle and endAngle
function describeWedge(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1";

  return [
    `M ${cx} ${cy}`,
    `L ${start.x} ${start.y}`,
    `A ${r} ${r} 0 ${largeArcFlag} 0 ${end.x} ${end.y}`,
    "Z",
  ].join(" ");
}

interface PieChartProps {
  data: CategorySlice[];
  selectedIndex: number | null;
  onSelectSlice: (index: number | null) => void;
}

function InteractivePieChart({ data, selectedIndex, onSelectSlice }: PieChartProps) {
  const total = data.reduce((sum, item) => sum + item.amount, 0);

  let cumulativeAngle = 0;
  const wedges = data.map((slice, index) => {
    const sliceAngle = total > 0 ? (slice.amount / total) * 360 : 0;
    const startAngle = cumulativeAngle;
    const endAngle = cumulativeAngle + sliceAngle;
    cumulativeAngle = endAngle;

    const midAngle = (startAngle + endAngle) / 2;
    const isSelected = selectedIndex === index;

    // Push the exploded slice outward along its own bisector angle
    const offset = isSelected
      ? polarToCartesian(0, 0, EXPLODE_OFFSET, midAngle)
      : { x: 0, y: 0 };

    const path = describeWedge(
      CENTER + offset.x,
      CENTER + offset.y,
      RADIUS,
      startAngle,
      endAngle
    );

    return { path, slice, index };
  });

  const selectedSlice = selectedIndex !== null ? data[selectedIndex] : null;

  return (
    <View style={styles.chartWrapper}>
      <Svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
        {wedges.map(({ path, slice, index }) => (
          <Path
            key={slice.label}
            d={path}
            fill={slice.color}
            stroke={Colors.background}
            strokeWidth={2}
            opacity={
              selectedIndex === null || selectedIndex === index ? 1 : 0.4
            }
            onPress={() =>
              onSelectSlice(selectedIndex === index ? null : index)
            }
          />
        ))}
      </Svg>

      {/* Centered label: total by default, selected category on tap */}
      <View style={styles.chartCenterLabel} pointerEvents="none">
        {selectedSlice ? (
          <>
            <Label color={Colors.text.secondary}>{selectedSlice.label}</Label>
            <Body size="lg" weight="semibold" color={Colors.text.primary}>
              MWK {selectedSlice.amount.toLocaleString()}
            </Body>
            <Label color={Colors.text.secondary}>
              {total > 0 ? ((selectedSlice.amount / total) * 100).toFixed(0) : 0}%
            </Label>
          </>
        ) : (
          <>
            <Label color={Colors.text.secondary}>Total Spent</Label>
            <Body size="lg" weight="semibold" color={Colors.text.primary}>
              MWK {total.toLocaleString()}
            </Body>
          </>
        )}
      </View>
    </View>
  );
}

export default function Analysis() {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const total = DUMMY_DATA.reduce((sum, item) => sum + item.amount, 0);

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.headerContainer}>
          <Heading size="lg" weight="semibold">
            Spending Analysis
          </Heading>
          <Label color={Colors.text.secondary}>July 2026</Label>
        </View>

        {/* Pie chart card */}
        <View style={[styles.chartCard, Shadows.md]}>
          <InteractivePieChart
            data={DUMMY_DATA}
            selectedIndex={selectedIndex}
            onSelectSlice={setSelectedIndex}
          />
          <Label color={Colors.text.light} style={styles.chartHint}>
            Tap a slice to see details
          </Label>
        </View>

        {/* Legend / breakdown list — also tappable, stays in sync with the chart */}
        <View style={styles.section}>
          <Heading size="md" weight="semibold" style={styles.sectionTitle}>
            Breakdown by category
          </Heading>

          <View style={styles.legendList}>
            {DUMMY_DATA.map((slice, index) => {
              const percent = total > 0 ? (slice.amount / total) * 100 : 0;
              const isLast = index === DUMMY_DATA.length - 1;
              const isSelected = selectedIndex === index;

              return (
                <TouchableOpacity
                  key={slice.label}
                  activeOpacity={0.7}
                  onPress={() =>
                    setSelectedIndex(isSelected ? null : index)
                  }
                  style={[
                    styles.legendItem,
                    !isLast && styles.legendItemBorder,
                    isSelected && styles.legendItemSelected,
                  ]}
                >
                  <View
                    style={[
                      styles.legendIconWrap,
                      { backgroundColor: slice.color + "15" },
                    ]}
                  >
                    <Ionicons name={slice.icon} size={18} color={slice.color} />
                  </View>
                  <View style={styles.legendTextWrap}>
                    <Body
                      size="md"
                      weight="semibold"
                      color={Colors.text.primary}
                    >
                      {slice.label}
                    </Body>
                    <Label color={Colors.text.secondary}>
                      {percent.toFixed(0)}% of spending
                    </Label>
                  </View>
                  <Body size="md" weight="semibold" color={Colors.text.primary}>
                    MWK {slice.amount.toLocaleString()}
                  </Body>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={{ height: Spacing["3xl"] }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingBottom: Spacing.xl,
  },
  headerContainer: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.sm,
    gap: 2,
  },
  chartCard: {
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.lg,
    marginBottom: Spacing["2xl"],
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: Spacing["2xl"],
    alignItems: "center",
  },
  chartWrapper: {
    justifyContent: "center",
    alignItems: "center",
  },
  chartCenterLabel: {
    position: "absolute",
    alignItems: "center",
    gap: 2,
  },
  chartHint: {
    marginTop: Spacing.md,
  },
  section: {
    paddingHorizontal: Spacing.lg,
  },
  sectionTitle: {
    marginBottom: Spacing.md,
  },
  legendList: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: "hidden",
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
  legendItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  legendItemSelected: {
    backgroundColor: Colors.accent + "10",
  },
  legendIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
  },
  legendTextWrap: {
    flex: 1,
    gap: 2,
  },
});