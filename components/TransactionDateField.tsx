import { Body, Label } from "@/components/Text";
import { Colors } from "@/constants/theme";
import DateTimePicker, {
  DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import {
  Platform,
  StyleProp,
  TextStyle,
  TouchableOpacity,
  View,
  ViewStyle,
} from "react-native";
import { transactionDateFieldStyles as styles } from "@/styles/transaction-date-field.styles";

interface TransactionDateFieldProps {
  value: Date;
  onChange: (date: Date) => void;
  label?: string;
  containerStyle?: StyleProp<ViewStyle>;
  labelStyle?: StyleProp<TextStyle>;
  inputStyle?: StyleProp<ViewStyle>;
  maximumDate?: Date;
}

const formatDate = (date: Date) =>
  date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

export function TransactionDateField({
  value,
  onChange,
  label = "Date",
  containerStyle,
  labelStyle,
  inputStyle,
  maximumDate,
}: TransactionDateFieldProps) {
  const [showPicker, setShowPicker] = useState(false);

  const handleChange = (
    event: DateTimePickerEvent,
    selectedDate?: Date,
  ) => {
    if (Platform.OS === "android") {
      setShowPicker(false);
    }

    if (event.type === "set" && selectedDate) {
      onChange(selectedDate);
    }
  };

  return (
    <View style={[styles.container, containerStyle]}>
      <Label weight="semibold" color={Colors.text.primary} style={labelStyle}>
        {label}
      </Label>

      <TouchableOpacity
        style={[styles.input, inputStyle]}
        onPress={() => setShowPicker((visible) => !visible)}
        activeOpacity={0.7}
      >
        <Body size="md" color={Colors.text.primary}>
          {formatDate(value)}
        </Body>
        <Ionicons
          name="calendar-outline"
          size={18}
          color={Colors.text.secondary}
        />
      </TouchableOpacity>

      {showPicker && (
        <>
          <DateTimePicker
            value={value}
            mode="date"
            display={Platform.OS === "ios" ? "spinner" : "default"}
            maximumDate={maximumDate}
            onChange={handleChange}
          />
          {Platform.OS === "ios" && (
            <TouchableOpacity
              style={styles.doneButton}
              onPress={() => setShowPicker(false)}
            >
              <Body size="sm" weight="semibold" color={Colors.accent}>
                Done
              </Body>
            </TouchableOpacity>
          )}
        </>
      )}
    </View>
  );
}
