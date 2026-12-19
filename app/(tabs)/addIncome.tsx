import { Body, Heading, Label } from "@/components/Text";
import { BottomSheet } from "@/components/BottomSheet";
import { TransactionDateField } from "@/components/TransactionDateField";
import { Colors, Spacing } from "@/constants/theme";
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
import { autoFundBudgetsForIncome, insertAllocation } from "@/lib/allocations";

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

  const [budgets, setBudgets] = useState<any[]>([]);
  const [savingsGoals, setSavingsGoals] = useState<any[]>([]);
  const [investments, setInvestments] = useState<any[]>([]);

  const [allocationPickerVisible, setAllocationPickerVisible] = useState(false);
  const [allocationTargetPicker, setAllocationTargetPicker] = useState<number | null>(null);
  const [allocations, setAllocations] = useState<
    { kind: "budget" | "savings" | "investment"; targetId: string | null; amount: string }[]
  >([]);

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

  const loadAllocationsData = useCallback(async () => {
    if (!user) return;

    const [budgetsRes, goalsRes, investmentsRes, categoriesRes] = await Promise.all([
      supabase
        .from("bgtr_budgets")
        .select("id, name, category_id, budgeted_amount, status")
        .eq("user_id", user.id),
      supabase
        .from("bgtr_savings_goals")
        .select("id, name")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("bgtr_investments")
        .select("id, name")
        .eq("user_id", user.id)
        .order("date", { ascending: false }),
      supabase
        .from("bgtr_categories")
        .select("id, name")
        .eq("type", "expense"),
    ]);

    if (budgetsRes.error) console.error("Error loading budgets for allocation:", budgetsRes.error);
    if (goalsRes.error) console.error("Error loading savings goals for allocation:", goalsRes.error);
    if (investmentsRes.error) console.error("Error loading investments for allocation:", investmentsRes.error);

    const categoryNameById = new Map(
      (categoriesRes.data || []).map((c: any) => [c.id, c.name]),
    );

    setBudgets(
      (budgetsRes.data || [])
        .filter((b: any) => b.status !== "inactive")
        .map((b: any) => {
          const categoryName = categoryNameById.get(b.category_id) || "Budget";
          const label = b.name?.trim() || categoryName;
          return {
            ...b,
            name: label,
            subtitle: b.name?.trim() ? categoryName : null,
          };
        }),
    );
    setSavingsGoals(goalsRes.data || []);
    setInvestments(investmentsRes.data || []);
  }, [user]);

  const addAllocation = (kind: "budget" | "savings" | "investment") => {
    setAllocations((prev) => [...prev, { kind, targetId: null, amount: "" }]);
    setAllocationPickerVisible(false);
  };

  const updateAllocation = (index: number, patch: any) => {
    setAllocations((prev) => prev.map((a, i) => (i === index ? { ...a, ...patch } : a)));
  };

  const removeAllocation = (index: number) => {
    setAllocations((prev) => prev.filter((_, i) => i !== index));
  };

  useEffect(() => {
    loadAllocationsData();
  }, [loadAllocationsData]);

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

    let manualTotal = 0;
    for (const a of allocations) {
      const amt = parseFloat(a.amount);
      if (!a.targetId) {
        showToast("warning", `Please select a ${a.kind} for each allocation`);
        return;
      }
      if (!a.amount.trim() || Number.isNaN(amt) || amt <= 0) {
        showToast("warning", "Please enter a valid allocation amount");
        return;
      }
      manualTotal += amt;
    }
    if (manualTotal > parsedAmount) {
      showToast("warning", "Allocations cannot exceed the income amount");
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
          budget_id: null,
          type: "income",
          amount: parsedAmount,
          description: note.trim(),
          transaction_date: transactionDate.toISOString(),
        },
      ])
      .select("id")
      .single();

    if (error || !data) {
      console.error("Error saving income:", error);
      setIsSaving(false);
      showToast("error", "Failed to save income");
      return;
    }

    const incomeId = data.id;

    // Manual allocations (budget/savings/investment) from the form
    for (const a of allocations) {
      const amt = parseFloat(a.amount);
      const allocError = await insertAllocation({
        user_id: user!.id as any,
        income_id: incomeId,
        amount: amt,
        budget_id: a.kind === "budget" ? a.targetId : null,
        goal_id: a.kind === "savings" ? a.targetId : null,
        investment_id: a.kind === "investment" ? a.targetId : null,
      });

      if (allocError) {
        console.error("Error saving allocation:", allocError);
        await supabase.from("bgtr_income_allocations").delete().eq("income_id", incomeId);
        await supabase.from("bgtr_savings_contributions").delete().eq("income_id", incomeId);
        await supabase.from("bgtr_transactions").delete().eq("id", incomeId).eq("user_id", user?.id);
        setIsSaving(false);
        showToast("error", "Failed to save allocation (check amount/remaining)");
        return;
      }

      // Keep existing savings ledger in sync for the Savings screen
      if (a.kind === "savings" && a.targetId) {
        await supabase.from("bgtr_savings_contributions").insert({
          goal_id: a.targetId,
          income_id: incomeId,
          amount: amt,
        });
      }
    }

    // Automatic funding by income type (never exceeds remaining)
    await autoFundBudgetsForIncome({
      userId: user!.id as any,
      incomeId,
      incomeCategoryId: categoryId,
      incomeAmount: parsedAmount,
    });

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
              Allocation <Label color={Colors.text.light}>(optional)</Label>
            </Label>

            <TouchableOpacity
              style={styles.dropdownRow}
              onPress={() => setAllocationPickerVisible(true)}
            >
              <Body size="md" color={Colors.text.primary}>Select allocation</Body>
              <Ionicons name="add-circle-outline" size={20} color={Colors.primary} />
            </TouchableOpacity>

            {allocations.map((alloc, index) => {
              const items = alloc.kind === "budget" ? budgets : alloc.kind === "savings" ? savingsGoals : investments;
              const selected = items.find((it: any) => it.id === alloc.targetId);
              const title = alloc.kind === "budget" ? "Budget" : alloc.kind === "savings" ? "Savings goal" : "Investment";
              return (
                <View key={`${alloc.kind}-${index}`} style={{ marginTop: Spacing.md, padding: Spacing.md, borderWidth: 1, borderColor: Colors.border, borderRadius: 12 }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                    <Label weight="semibold" color={Colors.text.primary}>{title}</Label>
                    <TouchableOpacity onPress={() => removeAllocation(index)}>
                      <Ionicons name="close-circle" size={20} color={Colors.text.secondary} />
                    </TouchableOpacity>
                  </View>

                  <TouchableOpacity
                    style={[styles.dropdownRow, { marginTop: Spacing.sm }]}
                    onPress={() => setAllocationTargetPicker(index)}
                  >
                    <Body size="md" color={selected ? Colors.text.primary : Colors.text.light}>
                      {selected ? selected.name : `Select ${title.toLowerCase()}`}
                    </Body>
                    <Ionicons name="chevron-down" size={20} color={Colors.text.primary} />
                  </TouchableOpacity>

                  <Label weight="semibold" color={Colors.text.primary} style={{ marginTop: Spacing.sm }}>
                    Amount
                  </Label>
                  <TextInput
                    style={styles.input}
                    placeholder="0.00"
                    placeholderTextColor={Colors.text.light}
                    keyboardType="decimal-pad"
                    value={alloc.amount}
                    onChangeText={(v) => updateAllocation(index, { amount: v })}
                  />
                </View>
              );
            })}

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

        <ScrollView showsVerticalScrollIndicator={false}>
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
        </ScrollView>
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

      <BottomSheet
        visible={allocationPickerVisible}
        onClose={() => setAllocationPickerVisible(false)}
        animationType="fade"
        overlayStyle={styles.pickerOverlay}
        sheetStyle={styles.pickerContainer}
        disableKeyboardAvoiding
      >
        <Label weight="semibold" color={Colors.text.primary} style={styles.pickerTitle}>Select allocation</Label>
        {(["budget", "savings", "investment"] as const).map((kind) => (
          <TouchableOpacity key={kind} style={styles.pickerItem} onPress={() => addAllocation(kind)}>
            <Body size="md" color={Colors.text.primary}>
              {kind === "budget" ? "Budget" : kind === "savings" ? "Savings" : "Investment"}
            </Body>
            <Ionicons name="chevron-forward" size={18} color={Colors.text.secondary} />
          </TouchableOpacity>
        ))}
      </BottomSheet>

      <BottomSheet
        visible={allocationTargetPicker !== null}
        onClose={() => setAllocationTargetPicker(null)}
        animationType="fade"
        overlayStyle={styles.pickerOverlay}
        sheetStyle={styles.pickerContainer}
        disableKeyboardAvoiding
      >
        {allocationTargetPicker !== null && (() => {
          const alloc = allocations[allocationTargetPicker];
          if (!alloc) return null;
          const items = alloc.kind === "budget" ? budgets : alloc.kind === "savings" ? savingsGoals : investments;
          const title = alloc.kind === "budget" ? "budget" : alloc.kind === "savings" ? "savings goal" : "investment";
          return (
            <>
              <Label weight="semibold" color={Colors.text.primary} style={styles.pickerTitle}>Select {title}</Label>
              {items.length === 0 ? (
                <Body size="sm" color={Colors.text.secondary} style={styles.pickerTitle}>
                  No {title}s found.
                </Body>
              ) : (
                items.map((item: any) => (
                  <TouchableOpacity
                    key={item.id}
                    style={styles.pickerItem}
                    onPress={() => {
                      updateAllocation(allocationTargetPicker, { targetId: item.id });
                      setAllocationTargetPicker(null);
                    }}
                  >
                    <Body size="md" color={alloc.targetId === item.id ? Colors.primary : Colors.text.primary} weight={alloc.targetId === item.id ? "semibold" : "regular"}>
                      {item.name}
                    </Body>
                    {item.subtitle ? (
                      <Label color={Colors.text.secondary}>{item.subtitle}</Label>
                    ) : null}
                    {alloc.targetId === item.id && <Ionicons name="checkmark" size={18} color={Colors.primary} />}
                  </TouchableOpacity>
                ))
              )}
            </>
          );
        })()}
      </BottomSheet>

    </SafeAreaView>

  );

}






