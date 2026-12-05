import { StyleSheet } from "react-native";
import { Colors, Spacing, BorderRadius, Shadows } from "@/constants/theme";

export const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: "transparent",
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
    paddingTop: 8,
    elevation: 0,
    shadowOpacity: 0,
  },
  tabBarIOS: {
    height: 88,
    paddingBottom: 28,
    marginBottom: 40,
  },
  tabBarLabel: {
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    marginTop: 2,
  },
  tabIconContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 4,
  },
  activeIndicator: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.accent,
    marginTop: 3,
  },
});
