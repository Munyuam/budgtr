import { Colors, Typography } from "@/constants/theme";
import { Text as RNText, TextProps } from "react-native";
import { textStyles as styles } from "@/styles/Text.styles";

// Map weight tokens to loaded Expo Google Font family names
const FONT_FAMILY: Record<string, string> = {
  "300": "Inter_300Light",
  "400": "Inter_400Regular",
  "600": "Inter_600SemiBold",
  "700": "Inter_700Bold",
};

function getFontFamily(weight: "light" | "regular" | "semibold" | "bold"): string {
  const w = Typography.weights[weight];
  return FONT_FAMILY[w] || "Inter_400Regular";
}

interface HeadingProps extends TextProps {
  children: React.ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
  weight?: "light" | "regular" | "semibold" | "bold";
  color?: string;
}

export const Heading = ({
  children,
  size = "lg",
  weight = "semibold",
  color = Colors.text.primary,
  style,
  ...props
}: HeadingProps) => {
  return (
    <RNText
      style={[
        styles[size],
        { fontFamily: getFontFamily(weight), color },
        style,
      ]}
      {...props}
    >
      {children}
    </RNText>
  );
};

interface BodyProps extends TextProps {
  children: React.ReactNode;
  size?: "sm" | "md" | "lg";
  weight?: "light" | "regular" | "semibold";
  color?: string;
}

export const Body = ({
  children,
  size = "md",
  weight = "regular",
  color = Colors.text.primary,
  style,
  ...props
}: BodyProps) => {
  return (
    <RNText
      style={[
        styles[size],
        { fontFamily: getFontFamily(weight), color },
        style,
      ]}
      {...props}
    >
      {children}
    </RNText>
  );
};

interface LabelProps extends TextProps {
  children: React.ReactNode;
  weight?: "light" | "regular" | "semibold";
  color?: string;
}

export const Label = ({
  children,
  weight = "light",
  color = Colors.text.secondary,
  style,
  ...props
}: LabelProps) => {
  return (
    <RNText
      style={[
        styles.label,
        { fontFamily: getFontFamily(weight), color },
        style,
      ]}
      {...props}
    >
      {children}
    </RNText>
  );
};
