import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

interface WarningToastProps {
  message: string;
  onClose: () => void;
}

export default function WarningToast({
  message,
  onClose,
}: WarningToastProps) {
  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Ionicons
          name="warning"
          size={24}
          color="#f59e0b"
        />

        <Text style={styles.text}>
          {message}
        </Text>
      </View>

      <TouchableOpacity onPress={onClose}>
        <Ionicons
          name="close"
          size={22}
          color="#92400e"
        />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    top: 50,
    left: 20,
    right: 20,

    backgroundColor: "#fffbeb",
    borderRadius: 12,
    padding: 15,

    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",

    elevation: 5,
  },

  content: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginRight: 10,
  },

  text: {
    flex: 1,
    color: "#92400e",
    fontWeight: "600",
  },
});