export const Colors = {
  primary: "#0F3D3E", // Deep Teal
  accent: "#FF6F59", // Coral
  background: "#FBF8F3", // Warm Off-White
  surface: "#FFFDF8", // Soft surface tint
  text: {
    primary: "#0F3D3E",
    secondary: "#5A6F70",
    light: "#7A8E8F",
    inverse: "#FBF8F3",
  },
  status: {
    success: "#2F7D5F", // Green
    danger: "#E85D4A", // Coral red
    warning: "#D88A2F", // Amber
  },
  divider: "#E7E0D5",
  border: "#E7E0D5",
};

export const Typography = {
  fontFamily: "Inter",
  weights: {
    light: "300" as const,
    regular: "400" as const,
    semibold: "600" as const,
    bold: "700" as const,
  },
  sizes: {
    xs: 12,
    sm: 14,
    base: 16,
    lg: 18,
    xl: 20,
    "2xl": 24,
    "3xl": 28,
    "4xl": 32,
    "5xl": 40,
  },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  "2xl": 24,
  "3xl": 32,
  "4xl": 40,
  "5xl": 48,
};

export const BorderRadius = {
  xs: 8,
  sm: 10,
  md: 12,
  lg: 12,
  xl: 12,
  "2xl": 12,
  full: 9999,
  pill: 50,
};

export const Shadows = {
  sm: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 2,
    elevation: 1,
  },
  md: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  lg: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
};
