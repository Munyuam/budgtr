import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { warningToastStyles as styles } from "@/styles/WarningToast.styles";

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