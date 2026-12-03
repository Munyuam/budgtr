import React from "react";
import { View, TouchableOpacity, StyleSheet } from "react-native";
import { router } from "expo-router";
import NetInfo from "@react-native-community/netinfo";
import { Ionicons } from "@expo/vector-icons";

import { Heading, Body } from "@/components/Text";
import { Colors, Spacing } from "@/constants/theme";

export default function OfflineScreen() {

  const checkConnection = async () => {
    const state = await NetInfo.fetch();

    if (state.isConnected && state.isInternetReachable) {
      router.replace("/(tabs)"); 
    }
    
  };

  return (
    <View style={styles.container}>
      <Ionicons
        name="cloud-offline-outline"
        size={90}
        color={Colors.status.danger}
      />

      <Heading style={styles.title}>You&apos;re Offline</Heading>

      <Body
        style={styles.description}
        color={Colors.text.secondary}
      >
        No internet connection was detected. Please check your Wi-Fi or mobile
        data and try again.
      </Body>

      <TouchableOpacity style={styles.button} onPress={checkConnection}>
        <Body color={Colors.text.inverse} weight="semibold">
          Try Again
        </Body>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: Spacing.lg,
    backgroundColor: Colors.background,
  },
  title: {
    marginTop: Spacing.lg,
    marginBottom: Spacing.sm,
    textAlign: "center",
  },
  description: {
    textAlign: "center",
    marginBottom: Spacing.xl,
    lineHeight: 22,
  },
  button: {
    backgroundColor: Colors.primary,
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 12,
  },
});