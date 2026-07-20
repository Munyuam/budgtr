import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { alertToastStyles as styles } from "@/styles/AlertToast.styles";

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