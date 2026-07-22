import { Button } from "@/components/Button";
import { Body, Heading } from "@/components/Text";
import { Colors, Spacing } from "@/constants/theme";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import {
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { onboardingStyles as styles } from "@/styles/onboarding.styles";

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
    router.replace("/login-setup");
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
        <Ionicons name={slide.iconName} size={80} color={Colors.primary} />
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
                  index === currentSlide ? Colors.primary : Colors.divider,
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