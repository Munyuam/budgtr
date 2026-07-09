import { useEffect } from "react";
import { BorderRadius, Colors, Spacing, Typography } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { Dimensions, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import {supabase} from "@/lib/supabase";


const { width } = Dimensions.get("window");
const BUTTON_SIZE = (width - Spacing.lg * 2 - Spacing.md * 2) / 3;

interface PINPadProps {
  onNumberPress: (number: string) => void;
  onDelete: () => void;
}

export const PINPad = ({ onNumberPress, onDelete }: PINPadProps) => {
  const numbers = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

  useEffect(() => {
    const testConnection = async ()=>{
      const {data, error} = await supabase.from('bgtr_users').select('*');
      if(error){
        console.error("Error fetching data from Supabase:", error);
      } else {
        console.log("Data fetched from Supabase:", data);
      }
    }
    testConnection();
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.grid}>
        {numbers.map((num) => (
          <TouchableOpacity
            key={num}
            style={styles.button}
            onPress={() => onNumberPress(num)}
            activeOpacity={0.6}
          >
            <Text style={styles.buttonText}>{num}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.bottomRow}>
        <View style={styles.emptyButton} />
        <TouchableOpacity
          style={styles.button}
          onPress={() => onNumberPress("0")}
          activeOpacity={0.6}
        >
          <Text style={styles.buttonText}>0</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.button}
          onPress={onDelete}
          activeOpacity={0.6}
        >
          <Ionicons name="backspace-outline" size={26} color={Colors.text.primary} />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.lg,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: Spacing.md,
    gap: Spacing.md,
  },
  button: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE * 0.7,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.surface,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: Colors.border,
  },
  buttonText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: Typography.sizes["2xl"],
    color: Colors.text.primary,
  },
  bottomRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: Spacing.md,
  },
  emptyButton: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE * 0.7,
  },
});
