import React from "react";
import { View, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { successToastStyles as styles } from "@/styles/SuccessToast.styles";

export default function SuccessToast({
  message,
}:{
  message:string;
}) {
  return (
    <View style={styles.container}>
      <Ionicons
        name="checkmark-circle"
        size={24}
        color="#22c55e"
      />
      <Text style={styles.text}>
        {message}
      </Text>
    </View>
  );
}