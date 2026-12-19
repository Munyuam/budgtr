import { Body, Heading, Label } from "@/components/Text";
import { Colors, Spacing, BorderRadius } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { formatAccountName } from "@/lib/accounts";
import { supabase } from "@/lib/supabase";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function BudgetDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [budget, setBudget] = useState<any>(null);
  const [linkedIncomes, setLinkedIncomes] = useState<any[]>([]);
  const [spent, setSpent] = useState(0);

  const [funded, setFunded] = useState(0);

  const load = useCallback(async () => {
    if (!user || !id) {
      setLoading(false);
      return;
    }
    setLoading(true);

    const { data } = await supabase
      .from("bgtr_budgets")
      .select("id, name, budgeted_amount, status, category_id, account_id, income_category_id, bgtr_categories!bgtr_budgets_category_id_fkey(name), bgtr_accounts(name), income_category:bgtr_categories!bgtr_budgets_income_category_id_fkey(name)")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    setBudget(data || null);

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
        <Heading size="md" weight="semibold">Budget details</Heading>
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
                  <Body size="md" weight="semibold">{income.description || income.bgtr_categories?.name || "Income"}</Body>
                  <Label color={Colors.text.secondary}>
                    MWK {Number(income.amount || 0).toLocaleString()} • funded MWK {Number(income.allocated || 0).toLocaleString()} {income.transaction_date ? `• ${new Date(income.transaction_date).toLocaleDateString()}` : ""}
                  </Label>
                </View>
              ))
            )}
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
