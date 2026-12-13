import { Body, Label } from "@/components/Text";
import { Colors } from "@/constants/theme";
import { StyleSheet, View } from "react-native";
import Svg, { Circle, G } from "react-native-svg";

export type DonutSlice = {
  label: string;
  value: number;
  color: string;
};

interface DonutChartProps {
  data: DonutSlice[];
  size?: number;
  strokeWidth?: number;
  centerLabel?: string;
  centerValue?: string;
}

export function DonutChart({
  data,
  size = 180,
  strokeWidth = 28,
  centerLabel,
  centerValue,
}: DonutChartProps) {
  const total = data.reduce((sum, slice) => sum + slice.value, 0);
  const radius = (size - strokeWidth) / 2;
  const center = size / 2;
  const circumference = 2 * Math.PI * radius;
  let runningOffset = 0;

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <Circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={Colors.divider}
          strokeWidth={strokeWidth}
        />
        <G transform={`rotate(-90 ${center} ${center})`}>
          {data.map((slice) => {
            const length =
              total > 0 ? (slice.value / total) * circumference : 0;
            const offset = runningOffset;
            runningOffset += length;

            return (
              <Circle
                key={slice.label}
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke={slice.color}
                strokeWidth={strokeWidth}
                strokeDasharray={`${length} ${Math.max(
                  0,
                  circumference - length,
                )}`}
                strokeDashoffset={-offset}
                strokeLinecap="butt"
              />
            );
          })}
        </G>
      </Svg>

      <View style={styles.center} pointerEvents="none">
        {centerLabel ? (
          <Label color={Colors.text.secondary}>{centerLabel}</Label>
        ) : null}
        {centerValue ? (
          <Body
            size="sm"
            weight="semibold"
            color={Colors.text.primary}
            numberOfLines={1}
            adjustsFontSizeToFit
            style={styles.centerValue}
          >
            {centerValue}
          </Body>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  centerValue: {
    marginTop: 2,
    textAlign: "center",
  },
});
