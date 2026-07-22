import { Body, Heading, Label } from "@/components/Text";
import { BorderRadius, Colors, Spacing } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import SuccessToast from "@/components/SuccessToast";
import WarningToast from "@/components/WarningToast";
import AlertToast from "@/components/AlertToast";

import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { useAuth } from "@/context/AuthContext";

export default function AddExpenseScreen() {
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [note, setNote] = useState("");
  const [otherLabel, setOtherLabel] = useState("");
  const [labelPickerVisible, setLabelPickerVisible] = useState(false);

  const [expenseCategories, setExpenseCategories] = useState<any[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<any>(null);

  const [successToastVisible, setSuccessToastVisible] = useState(false);
  const [warningMessage, setWarningMessage] = useState("");
  const [alertMessage, setAlertMessage] = useState("");

  const { user } = useAuth();

  useEffect(() => {
      fetchCategories();
    }, []);
  

  const fetchCategories = async () => {

    const { data, error } = await supabase
      .from("bgtr_categories")
      .select("*")
      .eq("type", "expense");


    if (error) {
      console.error("Error fetching categories:", error);
      return;
    }


    setExpenseCategories(data || []);

    console.log("Expense categories:", data);
  };


  const handleSave = async () => {
    const finalCategory = category === "Other" ? otherLabel.trim() : category;


    if (!amount.trim()) {
      setWarningMessage("Please enter an amount");
      return;
    }
    
    if (!finalCategory) {
      setWarningMessage("Please enter category")
      return;
    }

    const { data, error } = await supabase
          .from("bgtr_transactions")
          .insert([
            {
              user_id: user?.id,
              category_id: selectedCategory?.id,
              type: "expense",
              amount: parseFloat(amount),
              description: note.trim(),
              transaction_date: new Date().toISOString(),
            },
          ]);
    
    
    
        if (error) {
          console.error("Error saving expense:", error);
          setAlertMessage("Failed to save expense");
          return;
    
        }
    
    
        console.log("Expense saved:", data);
    
        setSuccessToastVisible(true);
    
        setTimeout(() => {
        setSuccessToastVisible  (false);
        }, 4500);

  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View style={styles.headerRow}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.closeBtn}
          >
            <Ionicons name="close" size={24} color={Colors.text.primary} />
          </TouchableOpacity>
          <Heading size="md" weight="semibold">
            Add Expense
          </Heading>
          <View style={styles.closeBtn} />
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.card}>
            <Label weight="semibold" color={Colors.text.primary}>
              Amount

                 <Label color={Colors.status.danger}>
                   *
                 </Label>

            </Label>
            <TextInput
              style={styles.input}
              placeholder="0.00"
              placeholderTextColor={Colors.text.light}
              keyboardType="decimal-pad"
              value={amount}
              onChangeText={setAmount}
            />

            <Label
              weight="semibold"
              color={Colors.text.primary}
              style={styles.fieldLabel}
            >
              Category

                <Label color={Colors.status.danger}>
                  *
                </Label>
            
            </Label>
            <TouchableOpacity
              style={styles.input}
              onPress={() => setLabelPickerVisible(true)}
              activeOpacity={0.7}
            >
              <View style={styles.dropdownRow}>
                <Text
                  style={{
                    color: category ? Colors.text.primary : Colors.text.light,
                    fontFamily: "Inter_400Regular",
                  }}
                >
                  {category || "Select a category"}
                </Text>
                <Ionicons
                  name="chevron-down"
                  size={18}
                  color={Colors.text.secondary}
                />
              </View>
            </TouchableOpacity>

            {category === "Other" && (
              <>
                <Label
                  weight="semibold"
                  color={Colors.text.primary}
                  style={styles.fieldLabel}
                >
                  Specify category
                </Label>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Car repair"
                  placeholderTextColor={Colors.text.light}
                  value={otherLabel}
                  onChangeText={setOtherLabel}
                />
              </>
            )}

            <Label
              weight="semibold"
              color={Colors.text.primary}
              style={styles.fieldLabel}
            >
              Note
            </Label>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Optional note"
              placeholderTextColor={Colors.text.light}
              multiline
              value={note}
              onChangeText={setNote}
            />
          </View>

          <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
            <Body size="md" weight="semibold" color={Colors.text.inverse}>
              Save Expense
            </Body>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Label picker modal */}
      <Modal
        visible={labelPickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setLabelPickerVisible(false)}
      >
        <Pressable
          style={styles.pickerOverlay}
          onPress={() => setLabelPickerVisible(false)}
        >
          <View style={styles.pickerContainer}>
            <Label
              weight="semibold"
              color={Colors.text.primary}
              style={styles.pickerTitle}
            >
              Select a category
            </Label>

            <ScrollView
                showsVerticalScrollIndicator={false}
                style={styles.categoryScroll}
            >

            {expenseCategories.map((category) => (

            <TouchableOpacity

                key={category.id}

                style={styles.pickerItem}

                onPress={() => {

                setSelectedCategory(category);

                setCategory(category.name);

                setLabelPickerVisible(false);

                }}

            >


                <Body
                size="md"
                color={
                    selectedCategory?.id === category.id
                    ? Colors.primary
                    : Colors.text.primary
                }
                weight={
                    selectedCategory?.id === category.id
                    ? "semibold"
                    : "regular"
                }
                >

                {category.name}

                </Body>



                {
                selectedCategory?.id === category.id && (

                    <Ionicons
                    name="checkmark"
                    size={18}
                    color={Colors.primary}
                    />

                )
                }


            </TouchableOpacity>

            ))}

            </ScrollView>
          </View>
        </Pressable>
      </Modal>

      {
        successToastVisible && (
            <SuccessToast message="Expense added successfully" />
        )
    
      }
     {
     warningMessage !== "" && (
        <WarningToast
        message={warningMessage}
        onClose={() => setWarningMessage("")}
        />
    )
    }

    {
    alertMessage !== "" && (
        <AlertToast
        message={alertMessage}
        onClose={() => setAlertMessage("")}
        />
    )
    }
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  keyboardView: {
    flex: 1,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
    paddingTop: 40,
    paddingBottom: Spacing.lg,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
  },
  fieldLabel: {
    marginTop: Spacing.md,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    marginTop: Spacing.sm,
    color: Colors.text.primary,
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: "top",
  },
  saveButton: {
    marginTop: Spacing.xl,
    backgroundColor: Colors.status.danger,
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.md,
    alignItems: "center",
  },
  dropdownRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  pickerOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.3)",
    justifyContent: "flex-end",
  },
  pickerContainer:{
  backgroundColor:Colors.surface,
  borderTopLeftRadius:BorderRadius.xl,
  borderTopRightRadius:BorderRadius.xl,
  paddingHorizontal:Spacing["2xl"],
  paddingTop:Spacing.lg,
  paddingBottom:Spacing["3xl"],

  maxHeight:"70%",
},
  pickerTitle: {
    marginBottom: Spacing.md,
    textAlign: "center",
  },
  pickerItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },

categoryScroll:{
    maxHeight:400,
 },

});