import { Button } from "@/components/Button";
import { Body, Heading } from "@/components/Text";
import { Colors, Spacing, Typography } from "@/constants/theme";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import {
  Dimensions,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const slides = [
  {
    iconName: "wallet" as const,
    title: "Track every shilling.",
    subtitle:
      "Monitor your spending and see exactly where your money goes every month.",
  },
  {
    iconName: "bar-chart" as const,
    title: "Budget with intention.",
    subtitle: "Set budgets for each category and stay confidently in control.",
  },

  {
    iconName: "cloud-offline" as const,
    title: "Works offline, always.",
    subtitle:
      "Your data stays on your device. Sync to the cloud whenever you're ready.",
  },
];

export default function OnboardingScreen() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const insets = useSafeAreaInsets();

  const handleNext = async() => {
  if (currentSlide < slides.length - 1) {
    setCurrentSlide(currentSlide + 1);
  } else {
    await AsyncStorage.setItem("hasOnboarded", "true");
    router.replace("/pin-setup");
  }
}

  const slide = slides[currentSlide];

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: insets.top,
          paddingBottom: insets.bottom + Spacing["2xl"],
        },
      ]}
    >
      {/* Slide content */}
    <View style={styles.slideContainer}>
      <View style={styles.iconWrapper}>
        <Ionicons name={slide.iconName} size={80} color={Colors.accent} />
      </View>

      <Heading
        size="lg"
        weight="semibold"
        color={Colors.text.primary}
        style={styles.title}
      >
        {slide.title}
      </Heading>

      <Body
        size="md"
        weight="light"
        color={Colors.text.secondary}
        style={styles.subtitle}
      >
        {slide.subtitle}
      </Body>
    </View>

      {/* Progress dots */}
      <View style={styles.dotsContainer}>
        {slides.map((_, index) => (
          <TouchableOpacity
            key={index}
            onPress={() => setCurrentSlide(index)}
            style={[
              styles.dot,
              {
                backgroundColor:
                  index === currentSlide ? Colors.accent : Colors.divider,
                width: index === currentSlide ? 24 : 8,
              },
            ]}
          />
        ))}
      </View>

      {/* CTA button */}
      <View style={styles.buttonContainer}>
        <Button
          label={currentSlide === slides.length - 1 ? "Get Started" : "Next"}
          onPress={handleNext}
          variant="primary"
          size="lg"
          style={styles.fullButton}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    justifyContent: "space-between",
  },
  slideContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: Spacing["2xl"],
  },
  iconWrapper: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: Colors.accent + "15",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: Spacing["3xl"],
  },
  title: {
    marginBottom: Spacing.lg,
    textAlign: "center",
    fontSize: 28,
    lineHeight: 36,
  },
  subtitle: {
    textAlign: "center",
    lineHeight: Typography.sizes.base * 1.7,
  },
  dotsContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing["3xl"],
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  buttonContainer: {
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  fullButton: {
    width: "100%",
  },
});