import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

interface AlertToastProps {
  message: string;
  onClose: () => void;
}

export default function AlertToast({
  message,
  onClose,
}: AlertToastProps) {
  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Ionicons
          name="alert-circle"
          size={24}
          color="#dc2626"
        />

        <Text style={styles.text}>
          {message}
        </Text>
      </View>

      <TouchableOpacity
        onPress={onClose}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <Ionicons
          name="close"
          size={22}
          color="#991b1b"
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

    backgroundColor: "#fef2f2",

    padding: 15,
    borderRadius: 12,

    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",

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
    color: "#991b1b",
    fontWeight: "600",
  },
});