import { Body, Heading, Label } from "@/components/Text";
import { Colors } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState, useEffect, useCallback } from "react";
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
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { useAuth } from "@/context/AuthContext";
import { styles } from "@/styles/add-income.styles";


export default function AddIncomeScreen() {

  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");

  const [labelPickerVisible, setLabelPickerVisible] = useState(false);

  const [incomeCategories, setIncomeCategories] = useState<any[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<any>(null);

//   success, warning, and alert states displayed to the user after saving income
  const [successToastVisible, setSuccessToastVisible] = useState(false);
  const [warningMessage, setWarningMessage] = useState("");
  const [alertMessage, setAlertMessage] = useState("");

  const { user } = useAuth();


  const fetchCategories = useCallback(async () => {
    const { data, error } = await supabase
      .from("bgtr_categories")
      .select("*")
      .eq("type", "income");

    if (error) {
      console.error("Error fetching categories:", error);
      return;
    }

    setIncomeCategories(data || []);
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const handleSave = async () => {


    if (!amount.trim()) {
      console.log("Amount required");
      setWarningMessage("Please enter an amount");
      return;
    }

    if (!selectedCategory) {
      console.log("Category required");
      setWarningMessage("Please enter income category");
      return;
    }

    const { data, error } = await supabase
      .from("bgtr_transactions")
      .insert([
        {
          user_id: user?.id,
          category_id: selectedCategory?.id,
          type: "income",
          amount: parseFloat(amount),
          description: note.trim(),
          transaction_date: new Date().toISOString(),
        },
      ]);



    if (error) {
      console.error("Error saving income:", error);
      setAlertMessage("Failed to save income");
      return;

    }


    console.log("Income saved:", data);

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

            <Ionicons
              name="close"
              size={24}
              color={Colors.text.primary}
            />

          </TouchableOpacity>



          <Heading size="md" weight="semibold">
            Add Income
          </Heading>



          <View style={styles.closeBtn}/>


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

              style={styles.dropdownRow}
              onPress={() => setLabelPickerVisible(true)}

            >

              <Body size="md" color={Colors.text.primary}>

                {
                  selectedCategory
                  ? selectedCategory.name
                  : "Select category"
                }

              </Body>



              <Ionicons
                name="chevron-down"
                size={20}
                color={Colors.text.primary}
              />


            </TouchableOpacity>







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





          <TouchableOpacity
            style={styles.saveButton}
            onPress={handleSave}
          >

            <Body
              size="md"
              weight="semibold"
              color={Colors.text.inverse}
            >

              Save Income

            </Body>


          </TouchableOpacity>




        </ScrollView>


      </KeyboardAvoidingView>







      <Modal

        visible={labelPickerVisible}
        transparent
        animationType="fade"

        onRequestClose={() =>
          setLabelPickerVisible(false)
        }

      >


        <Pressable

          style={styles.pickerOverlay}
          onPress={() =>
            setLabelPickerVisible(false)
          }

        >


          <View style={styles.pickerContainer}>


            <Label
              weight="semibold"
              color={Colors.text.primary}
              style={styles.pickerTitle}
            >

              Select category

            </Label>




            {
              incomeCategories.map((category)=>(


                <TouchableOpacity

                  key={category.id}

                  style={styles.pickerItem}

                  onPress={()=>{
                    setSelectedCategory(category);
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


              ))
            }



          </View>


        </Pressable>



      </Modal>


         {
                successToastVisible && (
                    <SuccessToast message="Income added successfully" />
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






