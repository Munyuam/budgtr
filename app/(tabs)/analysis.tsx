import React from "react";
import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import { Body, Heading } from "@/components/Text";
import { Colors } from "@/constants/theme";
import { AnalysisStyles as styles } from "@/styles/Analysis.styles";

export default function Analysis() {
  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.emptyContainer}>
        <Ionicons
          name="hourglass-outline"
          size={80}
          color={Colors.text.primary}       
          />

        <Heading
          size="lg"
          weight="semibold"
          style={styles.title}
        >
          Oops!
        </Heading>

        <Body
          size="lg"
          color={Colors.text.secondary}
          style={styles.message}
        >
          Wait until month end to view your spending analysis.
        </Body>
      </View>
    </SafeAreaView>
  );
}

