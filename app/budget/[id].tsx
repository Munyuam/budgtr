import { Body, Heading, Label } from "@/components/Text";
import { BottomSheet } from "@/components/BottomSheet";
import { Colors, Spacing, BorderRadius } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { fetchAccounts, formatAccountName } from "@/lib/accounts";
import { autoFundBudgetFromExistingIncomes } from "@/lib/allocations";
import { supabase } from "@/lib/supabase";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type IoniconsName = React.ComponentProps<typeof Ionicons>["name"];

const CATEGORY_ICONS: Record<string, IoniconsName> = {
  "Food & Dining": "restaurant-outline",
  Transportation: "car-outline",
  Entertainment: "game-controller-outline",
  Utilities: "bulb-outline",
  "Health & Fitness": "fitness-outline",
  Shopping: "bag-outline",
  Other: "ellipsis-horizontal-outline",
};

const CATEGORY_COLORS: Record<string, string> = {
  "Food & Dining": "#FF9800",
  Transportation: "#2196F3",
  Entertainment: "#E91E63",
  Utilities: "#9C27B0",
  "Health & Fitness": "#4CAF50",
  Shopping: "#FF5722",
  Other: "#607D8B",
};

export default function BudgetDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [budget, setBudget] = useState<any>(null);
  const [linkedIncomes, setLinkedIncomes] = useState<any[]>([]);
  const [spent, setSpent] = useState(0);
  const [funded, setFunded] = useState(0);

  const [editVisible, setEditVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState("");
  const [budgetName, setBudgetName] = useState("");
  const [budgetAmount, setBudgetAmount] = useState("");
  const [budgetCategory, setBudgetCategory] = useState("");
  const [budgetCategoryId, setBudgetCategoryId] = useState<string | null>(null);
  const [categoryDropdownOpen, setCategoryDropdownOpen] = useState(false);
  const [categorySearch, setCategorySearch] = useState("");
  const [expenseCategories, setExpenseCategories] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<any>(null);
  const [accountDropdownOpen, setAccountDropdownOpen] = useState(false);
  const [incomeCategories, setIncomeCategories] = useState<any[]>([]);
  const [selectedIncomeCategory, setSelectedIncomeCategory] = useState<any>(null);
  const [incomeCategoryDropdownOpen, setIncomeCategoryDropdownOpen] = useState(false);
  const [status, setStatus] = useState<"active" | "inactive">("active");

  const load = useCallback(async () => {
    if (!user || !id) {
      setLoading(false);
      return;
    }
    setLoading(true);

    const [{ data }, catRes, acctData, incomeCatRes] = await Promise.all([
      supabase
        .from("bgtr_budgets")
        .select("id, name, budgeted_amount, status, category_id, account_id, income_category_id, bgtr_categories!bgtr_budgets_category_id_fkey(name), bgtr_accounts(name), income_category:bgtr_categories!bgtr_budgets_income_category_id_fkey(name)")
        .eq("id", id)
        .eq("user_id", user.id)
        .single(),
      supabase.from("bgtr_categories").select("id, name").eq("type", "expense"),
      fetchAccounts(user.id),
      supabase.from("bgtr_categories").select("id, name").eq("type", "income"),
    ]);

    setBudget(data || null);
    setExpenseCategories(catRes.data || []);
    setAccounts(acctData || []);
    setIncomeCategories(incomeCatRes.data || []);

    const now = new Date();
    const startDate = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    const endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59).toISOString();

    if (data?.category_id) {
      const { data: tx } = await supabase
        .from("bgtr_transactions")
        .select("amount")
        .eq("user_id", user.id)
        .eq("type", "expense")
        .eq("category_id", data.category_id)
        .gte("transaction_date", startDate)
        .lte("transaction_date", endDate);
      setSpent((tx || []).reduce((sum: number, t: any) => sum + (Number(t.amount) || 0), 0));
    } else {
      setSpent(0);
    }

    const { data: allocs } = await supabase
      .from("bgtr_income_allocations")
      .select("id, amount, income_id, created_at")
      .eq("user_id", user.id)
      .eq("budget_id", id)
      .order("created_at", { ascending: false });
    const allocRows = allocs || [];
    setFunded(allocRows.reduce((sum: number, r: any) => sum + (Number(r.amount) || 0), 0));

    const incomeIds = Array.from(new Set(allocRows.map((r: any) => r.income_id).filter(Boolean)));
    let incomeById: Record<string, any> = {};
    if (incomeIds.length > 0) {
      const { data: incomes } = await supabase
        .from("bgtr_transactions")
        .select("id, amount, description, transaction_date, bgtr_categories(name)")
        .in("id", incomeIds);
      (incomes || []).forEach((row: any) => { incomeById[row.id] = row; });
    }
    const linked = allocRows.map((r: any) => {
      const income = incomeById[r.income_id] || {};
      return {
        id: r.id,
        amount: income.amount,
        allocated: r.amount,
        description: income.description,
        transaction_date: income.transaction_date,
        bgtr_categories: income.bgtr_categories,
      };
    });
    setLinkedIncomes(linked);

    setLoading(false);
  }, [user, id]);

  useEffect(() => {
    load();
  }, [load]);

  const openEdit = () => {
    if (!budget) return;
    setBudgetName(budget.name || "");
    setBudgetAmount(String(Number(budget.budgeted_amount) || ""));
    setBudgetCategoryId(budget.category_id || null);
    const cat = expenseCategories.find((c) => c.id === budget.category_id);
    setBudgetCategory(cat?.name || budget?.bgtr_categories?.name || "");
    setSelectedAccount(accounts.find((a) => a.id === budget.account_id) || null);
    setSelectedIncomeCategory(incomeCategories.find((c) => c.id === budget.income_category_id) || null);
    setStatus(budget.status === "inactive" ? "inactive" : "active");
    setEditError("");
    setCategoryDropdownOpen(false);
    setAccountDropdownOpen(false);
    setIncomeCategoryDropdownOpen(false);
    setCategorySearch("");
    setEditVisible(true);
  };

  const handleSave = async () => {
    if (!user || !id) return;
    const amountValue = parseFloat(budgetAmount);
    if (!budgetAmount.trim() || isNaN(amountValue) || amountValue <= 0) {
      setEditError("Enter a valid amount.");
      return;
    }
    if (!budgetCategoryId) {
      setEditError("Select a category.");
      return;
    }
    setSaving(true);
    setEditError("");
    const { error } = await supabase
      .from("bgtr_budgets")
      .update({
        name: budgetName.trim() || null,
        category_id: budgetCategoryId,
        account_id: selectedAccount?.id ?? null,
        income_category_id: selectedIncomeCategory?.id ?? null,
        budgeted_amount: amountValue,
        status,
      })
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      console.error("Error updating budget:", error);
      setEditError("Could not save budget.");
      setSaving(false);
      return;
    }

    if (selectedIncomeCategory?.id) {
      await autoFundBudgetFromExistingIncomes({
        userId: user.id,
        budgetId: String(id),
        incomeCategoryId: String(selectedIncomeCategory.id),
        budgetedAmount: amountValue,
      });
    }

    setSaving(false);
    setEditVisible(false);
    await load();
  };

  const filteredCategories = expenseCategories.filter((cat) =>
    cat.name.toLowerCase().includes(categorySearch.toLowerCase())
  );

  const categoryName = budget?.name?.trim() || budget?.bgtr_categories?.name || "Budget";
  const accountName = budget?.bgtr_accounts?.name ? formatAccountName(budget.bgtr_accounts.name) : "Not set";
  const incomeType = budget?.income_category?.name || "Not set";
  const budgeted = Number(budget?.budgeted_amount) || 0;
  const remaining = budgeted - spent;
  const unfunded = Math.max(0, budgeted - funded);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.background }} edges={["top"]}>
      <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md, gap: Spacing.md }}>
        <TouchableOpacity onPress={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)/budget"))}>
          <Ionicons name="arrow-back" size={24} color={Colors.text.primary} />
        </TouchableOpacity>
        <Heading size="md" weight="semibold" style={{ flex: 1 }}>Budget details</Heading>
        {!loading && budget ? (
          <TouchableOpacity onPress={openEdit} style={{ padding: Spacing.xs }}>
            <Ionicons name="create-outline" size={22} color={Colors.primary} />
          </TouchableOpacity>
        ) : null}
      </View>

      {loading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : !budget ? (
        <View style={{ padding: Spacing.lg }}>
          <Label color={Colors.text.secondary}>Budget not found.</Label>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: Spacing.lg, gap: Spacing.lg }}>
          <View style={{ backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, padding: Spacing.lg, borderWidth: 1, borderColor: Colors.border, gap: Spacing.sm }}>
            <Heading size="md" weight="semibold">{categoryName}</Heading>
            {budget.name?.trim() ? <Label color={Colors.text.secondary}>{budget?.bgtr_categories?.name || "Category"}</Label> : null}
            <Label color={Colors.text.secondary}>Status: {budget.status === "inactive" ? "Inactive" : "Active"}</Label>
            <Body size="md">Budgeted: MWK {budgeted.toLocaleString()}</Body>
            <Body size="md" color={Colors.status.success}>Funded: MWK {funded.toLocaleString()}</Body>
            <Body size="md" color={Colors.status.warning}>Unfunded: MWK {unfunded.toLocaleString()}</Body>
            <Body size="md" color={Colors.status.danger}>Spent (this month): MWK {spent.toLocaleString()}</Body>
            <Body size="md" color={remaining >= 0 ? Colors.status.success : Colors.status.danger}>Remaining: MWK {remaining.toLocaleString()}</Body>
          </View>

          <View style={{ backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, padding: Spacing.lg, borderWidth: 1, borderColor: Colors.border, gap: Spacing.sm }}>
            <Label weight="semibold" color={Colors.text.primary}>Linked account</Label>
            <Body size="md" color={Colors.text.secondary}>{accountName}</Body>

            <Label weight="semibold" color={Colors.text.primary} style={{ marginTop: Spacing.sm }}>Income type</Label>
            <Body size="md" color={Colors.text.secondary}>{incomeType}</Body>
          </View>

          <View style={{ backgroundColor: Colors.surface, borderRadius: BorderRadius.lg, padding: Spacing.lg, borderWidth: 1, borderColor: Colors.border, gap: Spacing.sm }}>
            <Label weight="semibold" color={Colors.text.primary}>Linked income</Label>
            {linkedIncomes.length === 0 ? (
              <Body size="sm" color={Colors.text.secondary}>No income linked to this budget.</Body>
            ) : (
              linkedIncomes.map((income) => (
                <View key={income.id} style={{ paddingVertical: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.divider }}>
                  <Body size="md" weight="semibold" numberOfLines={1}>{income.description || income.bgtr_categories?.name || "Income"}</Body>
                  <Label color={Colors.text.secondary} numberOfLines={1}>
                    MWK {Number(income.amount || 0).toLocaleString()} • funded MWK {Number(income.allocated || 0).toLocaleString()} {income.transaction_date ? `• ${new Date(income.transaction_date).toLocaleDateString()}` : ""}
                  </Label>
                </View>
              ))
            )}
          </View>
        </ScrollView>
      )}

      <BottomSheet
        visible={editVisible}
        onClose={() => setEditVisible(false)}
        sheetStyle={{ backgroundColor: Colors.background, borderTopLeftRadius: BorderRadius.xl, borderTopRightRadius: BorderRadius.xl }}
      >
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={{ paddingHorizontal: Spacing.lg, paddingTop: Spacing.lg, gap: Spacing.sm, backgroundColor: Colors.background }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: Spacing.sm }}>
              <Heading size="md" weight="semibold">Edit budget</Heading>
              <TouchableOpacity onPress={() => setEditVisible(false)}>
                <Ionicons name="close" size={24} color={Colors.text.primary} />
              </TouchableOpacity>
            </View>

            <Label weight="semibold" color={Colors.text.primary}>Budget name <Label color={Colors.text.light}>(optional)</Label></Label>
            <TextInput
              style={{ borderWidth: 1, borderColor: Colors.border, borderRadius: BorderRadius.md, paddingHorizontal: Spacing.md, paddingVertical: Spacing.md, color: Colors.text.primary }}
              placeholder="e.g. Rent - March"
              placeholderTextColor={Colors.text.light}
              value={budgetName}
              onChangeText={setBudgetName}
            />

            <Label weight="semibold" color={Colors.text.primary} style={{ marginTop: Spacing.sm }}>Category</Label>
            <TouchableOpacity
              style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderWidth: 1, borderColor: Colors.border, borderRadius: BorderRadius.md, paddingHorizontal: Spacing.md, paddingVertical: Spacing.md }}
              onPress={() => { setCategoryDropdownOpen((p) => !p); setAccountDropdownOpen(false); setIncomeCategoryDropdownOpen(false); }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: Spacing.sm }}>
                <Ionicons name={CATEGORY_ICONS[budgetCategory] || "ellipsis-horizontal-outline"} size={18} color={CATEGORY_COLORS[budgetCategory] || Colors.primary} />
                <Body size="md">{budgetCategory || "Select category"}</Body>
              </View>
              <Ionicons name={categoryDropdownOpen ? "chevron-up" : "chevron-down"} size={18} color={Colors.text.secondary} />
            </TouchableOpacity>
            {categoryDropdownOpen && (
              <View style={{ borderWidth: 1, borderColor: Colors.border, borderRadius: BorderRadius.md, overflow: "hidden" }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: Spacing.sm, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.divider }}>
                  <Ionicons name="search-outline" size={16} color={Colors.text.light} />
                  <TextInput style={{ flex: 1, paddingVertical: Spacing.xs, color: Colors.text.primary }} placeholder="Search categories" placeholderTextColor={Colors.text.light} value={categorySearch} onChangeText={setCategorySearch} autoCorrect={false} />
                </View>
                <ScrollView style={{ maxHeight: 180 }} nestedScrollEnabled keyboardShouldPersistTaps="handled">
                  {filteredCategories.map((cat) => {
                    const isSelected = budgetCategoryId === cat.id;
                    return (
                      <TouchableOpacity key={cat.id} style={{ flexDirection: "row", alignItems: "center", gap: Spacing.sm, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, backgroundColor: isSelected ? Colors.primary + "12" : "transparent" }} onPress={() => { setBudgetCategory(cat.name); setBudgetCategoryId(cat.id); setCategoryDropdownOpen(false); setCategorySearch(""); }}>
                        <Ionicons name={CATEGORY_ICONS[cat.name] || "ellipsis-horizontal-outline"} size={16} color={CATEGORY_COLORS[cat.name] || Colors.primary} />
                        <Body size="sm" weight={isSelected ? "semibold" : "regular"}>{cat.name}</Body>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            )}

            <Label weight="semibold" color={Colors.text.primary} style={{ marginTop: Spacing.sm }}>Amount (MWK)</Label>
            <TextInput
              style={{ borderWidth: 1, borderColor: Colors.border, borderRadius: BorderRadius.md, paddingHorizontal: Spacing.md, paddingVertical: Spacing.md, color: Colors.text.primary }}
              placeholder="0"
              placeholderTextColor={Colors.text.light}
              value={budgetAmount}
              onChangeText={setBudgetAmount}
              keyboardType="numeric"
            />

            <Label weight="semibold" color={Colors.text.primary} style={{ marginTop: Spacing.sm }}>Account <Label color={Colors.text.light}>(optional)</Label></Label>
            <TouchableOpacity
              style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderWidth: 1, borderColor: Colors.border, borderRadius: BorderRadius.md, paddingHorizontal: Spacing.md, paddingVertical: Spacing.md }}
              onPress={() => { setAccountDropdownOpen((p) => !p); setCategoryDropdownOpen(false); setIncomeCategoryDropdownOpen(false); }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: Spacing.sm }}>
                <Ionicons name="wallet-outline" size={18} color={Colors.primary} />
                <Body size="md">{selectedAccount ? formatAccountName(selectedAccount.name) : "No account"}</Body>
              </View>
              <Ionicons name={accountDropdownOpen ? "chevron-up" : "chevron-down"} size={18} color={Colors.text.secondary} />
            </TouchableOpacity>
            {accountDropdownOpen && (
              <View style={{ borderWidth: 1, borderColor: Colors.border, borderRadius: BorderRadius.md, overflow: "hidden" }}>
                <ScrollView style={{ maxHeight: 180 }} nestedScrollEnabled keyboardShouldPersistTaps="handled">
                  <TouchableOpacity style={{ paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, backgroundColor: !selectedAccount ? Colors.primary + "12" : "transparent" }} onPress={() => { setSelectedAccount(null); setAccountDropdownOpen(false); }}>
                    <Body size="sm" weight={!selectedAccount ? "semibold" : "regular"}>No account</Body>
                  </TouchableOpacity>
                  {accounts.map((account) => {
                    const isSelected = selectedAccount?.id === account.id;
                    return (
                      <TouchableOpacity key={account.id} style={{ flexDirection: "row", alignItems: "center", gap: Spacing.sm, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, backgroundColor: isSelected ? Colors.primary + "12" : "transparent" }} onPress={() => { setSelectedAccount(account); setAccountDropdownOpen(false); }}>
                        <Ionicons name="wallet-outline" size={16} color={Colors.primary} />
                        <Body size="sm" weight={isSelected ? "semibold" : "regular"}>{formatAccountName(account.name)}</Body>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            )}

            <Label weight="semibold" color={Colors.text.primary} style={{ marginTop: Spacing.sm }}>Income type <Label color={Colors.text.light}>(optional)</Label></Label>
            <TouchableOpacity
              style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderWidth: 1, borderColor: Colors.border, borderRadius: BorderRadius.md, paddingHorizontal: Spacing.md, paddingVertical: Spacing.md }}
              onPress={() => { setIncomeCategoryDropdownOpen((p) => !p); setCategoryDropdownOpen(false); setAccountDropdownOpen(false); }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: Spacing.sm }}>
                <Ionicons name="cash-outline" size={18} color={Colors.status.success} />
                <Body size="md">{selectedIncomeCategory ? selectedIncomeCategory.name : "No income type"}</Body>
              </View>
              <Ionicons name={incomeCategoryDropdownOpen ? "chevron-up" : "chevron-down"} size={18} color={Colors.text.secondary} />
            </TouchableOpacity>
            {incomeCategoryDropdownOpen && (
              <View style={{ borderWidth: 1, borderColor: Colors.border, borderRadius: BorderRadius.md, overflow: "hidden" }}>
                <ScrollView style={{ maxHeight: 180 }} nestedScrollEnabled keyboardShouldPersistTaps="handled">
                  <TouchableOpacity style={{ paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, backgroundColor: !selectedIncomeCategory ? Colors.primary + "12" : "transparent" }} onPress={() => { setSelectedIncomeCategory(null); setIncomeCategoryDropdownOpen(false); }}>
                    <Body size="sm" weight={!selectedIncomeCategory ? "semibold" : "regular"}>No income type</Body>
                  </TouchableOpacity>
                  {incomeCategories.map((cat) => {
                    const isSelected = selectedIncomeCategory?.id === cat.id;
                    return (
                      <TouchableOpacity key={cat.id} style={{ flexDirection: "row", alignItems: "center", gap: Spacing.sm, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, backgroundColor: isSelected ? Colors.primary + "12" : "transparent" }} onPress={() => { setSelectedIncomeCategory(cat); setIncomeCategoryDropdownOpen(false); }}>
                        <Ionicons name="pricetag-outline" size={16} color={Colors.status.success} />
                        <Body size="sm" weight={isSelected ? "semibold" : "regular"}>{cat.name}</Body>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            )}

            <Label weight="semibold" color={Colors.text.primary} style={{ marginTop: Spacing.sm }}>Status</Label>
            <View style={{ flexDirection: "row", gap: Spacing.sm }}>
              {(["active", "inactive"] as const).map((s) => {
                const selected = status === s;
                return (
                  <TouchableOpacity key={s} onPress={() => setStatus(s)} style={{ paddingVertical: Spacing.sm, paddingHorizontal: Spacing.md, borderRadius: BorderRadius.full, borderWidth: 1, borderColor: selected ? Colors.primary : Colors.border, backgroundColor: selected ? Colors.primary + "12" : "transparent" }}>
                    <Body size="sm" weight={selected ? "semibold" : "regular"} color={selected ? Colors.primary : Colors.text.secondary}>{s === "active" ? "Active" : "Inactive"}</Body>
                  </TouchableOpacity>
                );
              })}
            </View>

            {editError ? (
              <View style={{ flexDirection: "row", alignItems: "center", gap: Spacing.sm, marginTop: Spacing.sm }}>
                <Ionicons name="alert-circle-outline" size={14} color={Colors.status.danger} />
                <Label color={Colors.status.danger}>{editError}</Label>
              </View>
            ) : null}

            <TouchableOpacity onPress={handleSave} disabled={saving} style={{ marginTop: Spacing.lg, backgroundColor: Colors.primary, borderRadius: BorderRadius.md, paddingVertical: Spacing.md, alignItems: "center", opacity: saving ? 0.7 : 1 }}>
              {saving ? <ActivityIndicator color={Colors.background} /> : <Body size="md" weight="semibold" color={Colors.background}>Save changes</Body>}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </BottomSheet>
    </SafeAreaView>
  );
}
