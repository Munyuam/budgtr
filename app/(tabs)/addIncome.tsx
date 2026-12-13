import { Body, Heading, Label } from "@/components/Text";
import { BottomSheet } from "@/components/BottomSheet";
import { TransactionDateField } from "@/components/TransactionDateField";
import { Colors } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { resolveCategoryId } from "@/lib/categories";
import {
  fetchAccounts,
  formatAccountName,
  pickDefaultAccount,
} from "@/lib/accounts";
import { useToast } from "@/context/ToastContext";

import {
  KeyboardAvoidingView,
  Platform,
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
  const [transactionDate, setTransactionDate] = useState(new Date());
  const [otherLabel, setOtherLabel] = useState("");

  const [labelPickerVisible, setLabelPickerVisible] = useState(false);

  const [incomeCategories, setIncomeCategories] = useState<any[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<any>(null);

  const [accounts, setAccounts] = useState<any[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<any>(null);
  const [accountPickerVisible, setAccountPickerVisible] = useState(false);

  const [isSaving, setIsSaving] = useState(false);

  const { user } = useAuth();
  const { showToast } = useToast();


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

  const loadAccounts = useCallback(async () => {
    if (!user) return;

    const data = await fetchAccounts(user.id);
    setAccounts(data);
    setSelectedAccount(pickDefaultAccount(data));
  }, [user]);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  const handleSave = async () => {
    if (isSaving) return;

    if (!amount.trim()) {
      showToast("warning", "Please enter an amount");
      return;
    }

    const parsedAmount = parseFloat(amount);

    if (Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      showToast("warning", "Please enter a valid amount");
      return;
    }

    if (!selectedCategory) {
      showToast("warning", "Please enter income category");
      return;
    }

    if (!selectedAccount) {
      showToast("warning", "Please select an account");
      return;
    }

    const isCustomCategory = selectedCategory.name === "Other";

    if (isCustomCategory && !otherLabel.trim()) {
      showToast("warning", "Please enter a category name");
      return;
    }

    setIsSaving(true);

    let categoryId = selectedCategory?.id ?? null;

    if (isCustomCategory) {
      categoryId = await resolveCategoryId(otherLabel.trim(), "income");

      if (!categoryId) {
        setIsSaving(false);
        showToast("error", "Failed to save category");
        return;
      }
    }

    const { data, error } = await supabase
      .from("bgtr_transactions")
      .insert([
        {
          user_id: user?.id,
          account_id: selectedAccount.id,
          category_id: categoryId,
          type: "income",
          amount: parsedAmount,
          description: note.trim(),
          transaction_date: transactionDate.toISOString(),
        },
      ]);

    if (error) {
      console.error("Error saving income:", error);
      setIsSaving(false);
      showToast("error", "Failed to save income");
      return;
    }

    console.log("Income saved:", data);

    setIsSaving(false);
    showToast("success", "Income added successfully");
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)");
    }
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
              Account
              <Label color={Colors.status.danger}>*</Label>
            </Label>

            <TouchableOpacity
              style={styles.dropdownRow}
              onPress={() => setAccountPickerVisible(true)}
            >
              <Body
                size="md"
                color={
                  selectedAccount ? Colors.text.primary : Colors.text.light
                }
              >
                {selectedAccount
                  ? formatAccountName(selectedAccount.name)
                  : "Select account"}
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

            {selectedCategory?.name === "Other" && (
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
                  placeholder="e.g. Bonus payout"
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

            <TransactionDateField
              value={transactionDate}
              onChange={setTransactionDate}
              maximumDate={new Date()}
              labelStyle={styles.fieldLabel}
              inputStyle={styles.input}
            />

          </View>





          <TouchableOpacity
            style={styles.saveButton}
            onPress={handleSave}
            disabled={isSaving}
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







      <BottomSheet
        visible={accountPickerVisible}
        onClose={() => setAccountPickerVisible(false)}
        animationType="fade"
        overlayStyle={styles.pickerOverlay}
        sheetStyle={styles.pickerContainer}
        disableKeyboardAvoiding
      >
        <Label
          weight="semibold"
          color={Colors.text.primary}
          style={styles.pickerTitle}
        >
          Select account
        </Label>

        {accounts.map((account) => (
          <TouchableOpacity
            key={account.id}
            style={styles.pickerItem}
            onPress={() => {
              setSelectedAccount(account);
              setAccountPickerVisible(false);
            }}
          >
            <Body
              size="md"
              color={
                selectedAccount?.id === account.id
                  ? Colors.primary
                  : Colors.text.primary
              }
              weight={
                selectedAccount?.id === account.id ? "semibold" : "regular"
              }
            >
              {formatAccountName(account.name)}
            </Body>

            {selectedAccount?.id === account.id && (
              <Ionicons name="checkmark" size={18} color={Colors.primary} />
            )}
          </TouchableOpacity>
        ))}

        {accounts.length === 0 && (
          <Body
            size="md"
            color={Colors.text.secondary}
            style={styles.pickerTitle}
          >
            No accounts available.
          </Body>
        )}
      </BottomSheet>

      <BottomSheet
        visible={labelPickerVisible}
        onClose={() => setLabelPickerVisible(false)}
        animationType="fade"
        overlayStyle={styles.pickerOverlay}
        sheetStyle={styles.pickerContainer}
        disableKeyboardAvoiding
      >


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
                    if (category.name !== "Other") {
                      setOtherLabel("");
                    }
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


      </BottomSheet>

    </SafeAreaView>

  );

}






