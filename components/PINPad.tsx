import { useEffect } from "react";
import { Colors } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { Text, TouchableOpacity, View } from "react-native";
import {supabase} from "@/lib/supabase";
import { pinPadStyles as styles } from "@/styles/PINPad.styles";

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
