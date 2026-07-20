import { StyleSheet } from "react-native";

export const successToastStyles = StyleSheet.create({
  container: {
    position: "absolute",
    bottom: 30,
    left: 20,
    right: 20,
    backgroundColor: "#ecfdf5",
    padding: 15,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    elevation: 5,
  },
  text: {
    fontSize: 15,
    color: "#166534",
    fontWeight: "600",
  },
});
