import { Body, Heading, Label } from "@/components/Text";
import { BottomSheet } from "@/components/BottomSheet";
import { Colors, Shadows, Spacing } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState, useEffect, useCallback } from "react";
import {
  ActivityIndicator,
  ScrollView,
  Switch,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/context/AuthContext";
import { fetchAccounts, formatAccountName, pickDefaultAccount } from "@/lib/accounts";
import { autoFundBudgetFromExistingIncomes } from "@/lib/allocations";
import { styles } from "@/styles/budget.styles";

type IoniconsName = React.ComponentProps<typeof Ionicons>["name"];

const CURRENT_MONTH_LABEL = new Date().toLocaleDateString("en-US", {
  month: "long",
  year: "numeric",
});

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

interface BudgetCardProps {
  budget: any;
  onToggleStatus: (id: string, newStatus: "active" | "inactive") => void;
}

const BudgetCard = ({ budget, onToggleStatus }: BudgetCardProps) => {
  const isActive = budget.status !== "inactive";
  const percentage = Math.min((budget.spent / budget.budgeted) * 100, 100);
  const isWarning = percentage >= 80;
  const isOver = percentage >= 100;
  const barColor = isOver
    ? Colors.status.danger
    : isWarning
      ? Colors.status.warning
      : Colors.primary;
  const iconName =
    CATEGORY_ICONS[budget.categoryName] || "ellipsis-horizontal-outline";
  const iconColor = CATEGORY_COLORS[budget.categoryName] || Colors.primary;

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.categoryLeft}>
          <View
            style={[
              styles.categoryIconBg,
              { backgroundColor: iconColor + "18" },
            ]}
          >
            <Ionicons name={iconName} size={20} color={iconColor} />
          </View>
          <View>
            <Body size="md" weight="semibold">
              {budget.displayName || budget.categoryName}
            </Body>
            {budget.displayName && budget.displayName !== budget.categoryName ? (
              <Label color={Colors.text.secondary}>{budget.categoryName}</Label>
            ) : null}
            <Label color={Colors.text.secondary}>
              MWK {budget.spent.toLocaleString()} of MWK{" "}
              {budget.budgeted.toLocaleString()}
            </Label>
            <Label color={Colors.text.light} style={{ marginTop: 2 }}>
              Funded MWK {(budget.funded || 0).toLocaleString()} • Unfunded MWK {(budget.unfunded || 0).toLocaleString()}
            </Label>
            {(budget.accountName || budget.incomeTypeName || budget.linkedIncomeLabel) ? (
              <Label color={Colors.text.light} style={{ marginTop: 2 }}>
                {[budget.accountName ? `Acct: ${budget.accountName}` : null, budget.incomeTypeName ? `Income: ${budget.incomeTypeName}` : null, budget.linkedIncomeLabel ? `Linked: ${budget.linkedIncomeLabel}` : null].filter(Boolean).join(" • ")}
              </Label>
            ) : null}
          </View>
        </View>
        <View
          style={[styles.percentageBadge, { backgroundColor: barColor + "15" }]}
        >
          <Body size="sm" weight="semibold" color={barColor}>
            {percentage.toFixed(0)}%
          </Body>
        </View>
      </View>

      {/* Progress bar */}
      <View style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            {
              width: `${percentage}%` as any,
              backgroundColor: barColor,
            },
          ]}
        />
      </View>

      {/* Status toggle */}
      <View style={styles.statusRow}>
        <Label color={isActive ? Colors.text.secondary : Colors.text.light}>
          {isActive ? "Active" : "Inactive"}
        </Label>
        <Switch
          value={isActive}
          onValueChange={(value) =>
            onToggleStatus(budget.id, value ? "active" : "inactive")
          }
          trackColor={{ false: Colors.divider, true: Colors.primary + "66" }}
          thumbColor={isActive ? Colors.primary : Colors.text.light}
        />
      </View>

      {isWarning && !isOver && (
        <View style={styles.warningRow}>
          <Ionicons
            name="warning-outline"
            size={12}
            color={Colors.status.warning}
          />
          <Label color={Colors.status.warning}> Running low on budget</Label>
        </View>
      )}
      {isOver && (
        <View style={styles.warningRow}>
          <Ionicons
            name="alert-circle-outline"
            size={12}
            color={Colors.status.danger}
          />
          <Label color={Colors.status.danger}> Budget exceeded</Label>
        </View>
      )}
    </View>
  );
};

export default function BudgetScreen() {
  const [budgets, setBudgets] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [addBudgetVisible, setAddBudgetVisible] = useState(false);
  const [budgetCategory, setBudgetCategory] = useState("");
  const [budgetCategoryId, setBudgetCategoryId] = useState<string | null>(null);
  const [budgetAmount, setBudgetAmount] = useState("");
  const [budgetError, setBudgetError] = useState("");
  const { user } = useAuth();

  // Category dropdown state
  const [expenseCategories, setExpenseCategories] = useState<any[]>([]);
  const [spentByCategory, setSpentByCategory] = useState<
    Record<string, number>
  >({});
  const [categoryDropdownOpen, setCategoryDropdownOpen] = useState(false);
  const [categorySearch, setCategorySearch] = useState("");

  const [accounts, setAccounts] = useState<any[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<any>(null);
  const [accountDropdownOpen, setAccountDropdownOpen] = useState(false);
  const [incomeCategories, setIncomeCategories] = useState<any[]>([]);
  const [selectedIncomeCategory, setSelectedIncomeCategory] = useState<any>(null);
  const [incomeCategoryDropdownOpen, setIncomeCategoryDropdownOpen] = useState(false);
  const [accountsById, setAccountsById] = useState<Record<string, string>>({});
  const [incomeCategoryNameById, setIncomeCategoryNameById] = useState<Record<string, string>>({});
  const [linkedIncomeByBudget, setLinkedIncomeByBudget] = useState<Record<string, string>>({});
  const [fundedByBudget, setFundedByBudget] = useState<Record<string, number>>({});
  const [budgetName, setBudgetName] = useState("");

  const fetchCategories = useCallback(async () => {
    const { data, error } = await supabase
      .from("bgtr_categories")
      .select("*")
      .eq("type", "expense");

    if (error) {
      console.error("Error fetching categories:", error);
      return;
    }

    setExpenseCategories(data || []);
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const loadBudgetFormData = useCallback(async () => {
    if (!user) return;
    const [acctData, incomeCatRes] = await Promise.all([
      fetchAccounts(user.id),
      supabase.from("bgtr_categories").select("id, name").eq("type", "income"),
    ]);
    setAccounts(acctData);
    setSelectedAccount((prev: any) => prev ?? pickDefaultAccount(acctData));
    setIncomeCategories(incomeCatRes.data || []);
    const acctMap: Record<string, string> = {};
    acctData.forEach((a: any) => { acctMap[a.id] = formatAccountName(a.name); });
    setAccountsById(acctMap);
    const catMap: Record<string, string> = {};
    (incomeCatRes.data || []).forEach((c: any) => { catMap[c.id] = c.name; });
    setIncomeCategoryNameById(catMap);
  }, [user]);

  useEffect(() => {
    loadBudgetFormData();
  }, [loadBudgetFormData]);

  // Default to the first category once categories load, if nothing selected yet
  useEffect(() => {
    if (expenseCategories.length > 0 && !budgetCategory) {
      setBudgetCategory(expenseCategories[0].name);
      setBudgetCategoryId(expenseCategories[0].id);
    }
  }, [expenseCategories, budgetCategory]);

  const filteredCategories = expenseCategories.filter((cat) =>
    cat.name.toLowerCase().includes(categorySearch.toLowerCase())
  );

  const fetchBudgets = useCallback(async () => {
    if (!user) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);

    const { data, error } = await supabase
      .from("bgtr_budgets")
      .select("*")
      .eq("user_id", user.id);

    if (error) {
      console.error("Error fetching budgets:", error);
      setIsLoading(false);
      return;
    }

    setBudgets(data || []);

    // Linked income (latest per budget) for card display + funded totals
    const budgetIds = (data || []).map((b: any) => b.id).filter(Boolean);
    if (budgetIds.length > 0) {
      const [linkedRes, allocRes] = await Promise.all([
        supabase
          .from("bgtr_income_allocations")
          .select("budget_id, amount, income_id, created_at")
          .eq("user_id", user.id)
          .in("budget_id", budgetIds)
          .order("created_at", { ascending: false }),
        supabase
          .from("bgtr_income_allocations")
          .select("budget_id, amount")
          .eq("user_id", user.id)
          .in("budget_id", budgetIds),
      ]);

      const fundedMap: Record<string, number> = {};
      (allocRes.data || []).forEach((row: any) => {
        if (!row.budget_id) return;
        fundedMap[row.budget_id] = (fundedMap[row.budget_id] || 0) + (Number(row.amount) || 0);
      });
      setFundedByBudget(fundedMap);

      const latestByBudget: Record<string, any> = {};
      (linkedRes.data || []).forEach((row: any) => {
        if (row.budget_id && !latestByBudget[row.budget_id]) latestByBudget[row.budget_id] = row;
      });
      const incomeIds = Array.from(new Set(Object.values(latestByBudget).map((r: any) => r.income_id).filter(Boolean)));
      let incomeById: Record<string, any> = {};
      if (incomeIds.length > 0) {
        const { data: incomes } = await supabase
          .from("bgtr_transactions")
          .select("id, amount, description, transaction_date")
          .in("id", incomeIds);
        (incomes || []).forEach((row: any) => { incomeById[row.id] = row; });
      }
      const map: Record<string, string> = {};
      Object.entries(latestByBudget).forEach(([budgetId, alloc]: any) => {
        const income = incomeById[alloc.income_id];
        const label = income?.description || "Income";
        const amt = Number(income?.amount) || 0;
        map[budgetId] = `${label} (MWK ${amt.toLocaleString()})`;
      });
      setLinkedIncomeByBudget(map);
    } else {
      setLinkedIncomeByBudget({});
      setFundedByBudget({});
    }

    // Sum this month's expenses per category so "spent" reflects transactions.
    const now = new Date();
    const startDate = new Date(
      now.getFullYear(),
      now.getMonth(),
      1,
    ).toISOString();
    const endDate = new Date(
      now.getFullYear(),
      now.getMonth() + 1,
      0,
      23,
      59,
      59,
    ).toISOString();

    const { data: transactions, error: transactionsError } = await supabase
      .from("bgtr_transactions")
      .select("category_id, amount")
      .eq("user_id", user.id)
      .eq("type", "expense")
      .gte("transaction_date", startDate)
      .lte("transaction_date", endDate);

    if (transactionsError) {
      console.error("Error fetching monthly expenses:", transactionsError);
      setIsLoading(false);
      return;
    }

    const totals: Record<string, number> = {};
    (transactions || []).forEach((transaction) => {
      if (!transaction.category_id) return;
      totals[transaction.category_id] =
        (totals[transaction.category_id] || 0) + transaction.amount;
    });
    setSpentByCategory(totals);
    setIsLoading(false);
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchBudgets();
    } else {
      setIsLoading(false);
    }
  }, [user, fetchBudgets]);

  const handleAddBudget = async () => {
    const amountValue = parseFloat(budgetAmount);
    if (!budgetAmount.trim() || isNaN(amountValue) || amountValue <= 0) {
      setBudgetError("Please enter a valid amount.");
      return;
    }
    if (!budgetCategoryId) {
      setBudgetError("Please select a category.");
      return;
    }
    if (!user) return;

    const { data: inserted, error } = await supabase
      .from("bgtr_budgets")
      .insert({
        user_id: user.id,
        category_id: budgetCategoryId,
        account_id: selectedAccount?.id ?? null,
        income_category_id: selectedIncomeCategory?.id ?? null,
        budgeted_amount: amountValue,
        name: budgetName.trim() || null,
      })
      .select("id")
      .single();

    if (error) {
      console.error("Error adding budget:", error);
      setBudgetError("Failed to add budget. Check if table exists.");
      return;
    }

    if (inserted?.id && selectedIncomeCategory?.id) {
      await autoFundBudgetFromExistingIncomes({
        userId: user.id,
        budgetId: String(inserted.id),
        incomeCategoryId: String(selectedIncomeCategory.id),
        budgetedAmount: amountValue,
      });
    }

    await fetchBudgets();
    setAddBudgetVisible(false);
    setBudgetAmount("");
    setBudgetCategory(expenseCategories[0]?.name || "");
    setBudgetCategoryId(expenseCategories[0]?.id || null);
    setSelectedAccount(pickDefaultAccount(accounts));
    setSelectedIncomeCategory(null);
    setBudgetName("");
    setBudgetError("");
    setCategoryDropdownOpen(false);
    setCategorySearch("");
    setAccountDropdownOpen(false);
    setIncomeCategoryDropdownOpen(false);
  };

  const updateBudgetStatus = async (
    budgetId: string,
    newStatus: "active" | "inactive"
  ) => {
    if (!user) return;

    const { error } = await supabase
      .from("bgtr_budgets")
      .update({ status: newStatus })
      .eq("id", budgetId)
      .eq("user_id", user.id);

    if (error) {
      console.error("Error updating budget status:", error);
      return;
    }

    await fetchBudgets();
  };

  // Resolve each budget's category name/icon/color from expenseCategories.
  // Active budgets are sorted to the top, inactive ones below — within each
  // group, sorted alphabetically by category name. An inactive budget is
  // treated as fully spent.
  const sortedBudgets = [...budgets]
    .map((b) => {
      const cat = expenseCategories.find((c) => c.id === b.category_id);
      const isInactive = b.status === "inactive";
      const budgeted = Number(b.budgeted_amount) || 0;
      const funded = fundedByBudget[b.id] || 0;
      return {
        ...b,
        categoryName: cat?.name || "Other",
        displayName: b.name?.trim() || cat?.name || "Other",
        budgeted,
        funded,
        unfunded: Math.max(0, budgeted - funded),
        spent: isInactive
          ? budgeted
          : (spentByCategory[b.category_id] ?? b.spent ?? 0),
        accountName: b.account_id ? accountsById[b.account_id] || null : null,
        incomeTypeName: b.income_category_id ? incomeCategoryNameById[b.income_category_id] || null : null,
        linkedIncomeLabel: linkedIncomeByBudget[b.id] || null,
      };
    })
    .sort((a, b) => {
      const aInactive = a.status === "inactive";
      const bInactive = b.status === "inactive";
      if (aInactive !== bInactive) {
        return aInactive ? 1 : -1;
      }
      return a.categoryName.localeCompare(b.categoryName);
    });

  const totalBudgeted = sortedBudgets.reduce((sum, b) => sum + b.budgeted, 0);
  const totalSpent = sortedBudgets.reduce((sum, b) => sum + b.spent, 0);
  const spentPercentage =
    totalBudgeted > 0 ? (totalSpent / totalBudgeted) * 100 : 0;
  const remaining = totalBudgeted - totalSpent;

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.headerContainer}>
          <Heading size="lg" weight="semibold">
            Monthly Budget
          </Heading>
          <Label color={Colors.text.secondary}>{CURRENT_MONTH_LABEL}</Label>
        </View>

        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Label color={Colors.text.secondary}>Loading budget...</Label>
          </View>
        ) : (
          <>
            {/* Overview card */}
            <View style={[styles.overviewCard, Shadows.md]}>
          <View style={styles.overviewStats}>
            <View style={styles.statItem}>
              <View style={styles.statIconWrapper}>
                <Ionicons
                  name="wallet-outline"
                  size={18}
                  color={Colors.primary}
                />
              </View>
              <Label color={Colors.text.secondary}>Budgeted</Label>
              <Body size="lg" weight="semibold" style={{textAlign: "center"}}>
                MWK {totalBudgeted.toLocaleString()}
              </Body>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <View
                style={[
                  styles.statIconWrapper,
                  { backgroundColor: Colors.status.danger + "12" },
                ]}
              >
                <Ionicons
                  name="card-outline"
                  size={18}
                  color={Colors.status.danger}
                />
              </View>
              <Label color={Colors.text.secondary}>Spent</Label>
              <Body size="lg" weight="semibold" color={Colors.status.danger} style={{textAlign: "center"}}>
                MWK {totalSpent.toLocaleString()}
              </Body>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <View
                style={[
                  styles.statIconWrapper,
                  { backgroundColor: Colors.status.success + "12" },
                ]}
              >
                <Ionicons
                  name="cash-outline"
                  size={18}
                  color={Colors.status.success}
                />
              </View>
              <Label color={Colors.text.secondary}>Remaining</Label>
              <Body size="lg" weight="semibold" color={Colors.status.success} style={{textAlign: "center"}}>
                MWK {remaining.toLocaleString()}
              </Body>
            </View>
          </View>

          <View style={styles.overallProgressSection}>
            <View style={styles.progressLabelRow}>
              <Label color={Colors.text.secondary}>Overall spending</Label>
              <Body
                size="sm"
                weight="semibold"
                color={
                  spentPercentage > 80
                    ? Colors.status.warning
                    : Colors.text.secondary
                }
              >
                {spentPercentage.toFixed(0)}%
              </Body>
            </View>
            <View style={styles.progressTrackLg}>
              <View
                style={[
                  styles.progressFillLg,
                  {
                    width: `${Math.min(spentPercentage, 100)}%` as any,
                    backgroundColor:
                      spentPercentage > 80
                        ? Colors.status.warning
                        : Colors.primary,
                  },
                ]}
              />
            </View>
          </View>
        </View>

        {/* Category breakdown */}
        <View style={styles.categoriesContainer}>
          <Heading size="md" weight="semibold" style={styles.sectionTitle}>
            By Category
          </Heading>
          {sortedBudgets.map((budget) => (
            <TouchableOpacity
              key={budget.id}
              activeOpacity={0.8}
              onPress={() => router.push({ pathname: "/budget/[id]", params: { id: budget.id } })}
            >
              <BudgetCard
                budget={budget}
                onToggleStatus={updateBudgetStatus}
              />
            </TouchableOpacity>
          ))}
          {budgets.length === 0 && (
            <View style={{ padding: Spacing.lg, alignItems: "center" }}>
              <Label color={Colors.text.secondary}>
                No budgets set up yet.
              </Label>
            </View>
          )}
            </View>
          </>
        )}

        <View style={{ height: Spacing["3xl"] }} />
      </ScrollView>

      {/* FAB */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => setAddBudgetVisible(true)}
      >
        <Ionicons name="add" size={28} color={Colors.background} />
      </TouchableOpacity>

      {/* Add Budget Modal */}
      <BottomSheet
        visible={addBudgetVisible}
        onClose={() => setAddBudgetVisible(false)}
        animationType="slide"
        overlayStyle={styles.modalOverlay}
        sheetStyle={styles.modalCard}
      >
              <View style={styles.modalHeader}>
                <Heading size="md" weight="semibold">
                  New Budget
                </Heading>
                <TouchableOpacity onPress={() => setAddBudgetVisible(false)}>
                  <Ionicons name="close" size={24} color={Colors.text.primary} />
                </TouchableOpacity>
              </View>

              <Label
                weight="semibold"
                color={Colors.text.primary}
                style={styles.modalFieldLabel}
              >
                Budget name <Label color={Colors.text.light}>(optional)</Label>
              </Label>
              <TextInput
                style={styles.modalInput}
                placeholder="e.g. Rent - March, Groceries home"
                placeholderTextColor={Colors.text.light}
                value={budgetName}
                onChangeText={setBudgetName}
              />

              <Label
                weight="semibold"
                color={Colors.text.primary}
                style={styles.modalFieldLabel}
              >
                Category
              </Label>

              <TouchableOpacity
                style={styles.dropdownTrigger}
                onPress={() => setCategoryDropdownOpen((prev) => !prev)}
              >
                <View style={styles.dropdownTriggerLeft}>
                  <Ionicons
                    name={
                      CATEGORY_ICONS[budgetCategory] ||
                      "ellipsis-horizontal-outline"
                    }
                    size={18}
                    color={CATEGORY_COLORS[budgetCategory] || Colors.primary}
                  />
                  <Body size="md">{budgetCategory || "Select category"}</Body>
                </View>
                <Ionicons
                  name={categoryDropdownOpen ? "chevron-up" : "chevron-down"}
                  size={18}
                  color={Colors.text.secondary}
                />
              </TouchableOpacity>

              {/* Dropdown panel with search */}
              {categoryDropdownOpen && (
                <View style={styles.dropdownPanel}>
                  <View style={styles.dropdownSearchRow}>
                    <Ionicons
                      name="search-outline"
                      size={16}
                      color={Colors.text.light}
                    />
                    <TextInput
                      style={styles.dropdownSearchInput}
                      placeholder="Search categories"
                      placeholderTextColor={Colors.text.light}
                      value={categorySearch}
                      onChangeText={setCategorySearch}
                      autoCorrect={false}
                    />
                  </View>
                  <ScrollView
                    style={styles.dropdownList}
                    nestedScrollEnabled
                    keyboardShouldPersistTaps="handled"
                  >
                    {filteredCategories.length === 0 && (
                      <Label
                        color={Colors.text.secondary}
                        style={{ padding: Spacing.md }}
                      >
                        No categories found
                      </Label>
                    )}
                    {filteredCategories.map((cat) => {
                      const iconName =
                        CATEGORY_ICONS[cat.name] || "ellipsis-horizontal-outline";
                      const iconColor = CATEGORY_COLORS[cat.name] || Colors.primary;
                      const isSelected = budgetCategory === cat.name;
                      return (
                        <TouchableOpacity
                          key={cat.id}
                          style={[
                            styles.dropdownItem,
                            isSelected && styles.dropdownItemActive,
                          ]}
                          onPress={() => {
                            setBudgetCategory(cat.name);
                            setBudgetCategoryId(cat.id);
                            setCategoryDropdownOpen(false);
                            setCategorySearch("");
                          }}
                        >
                          <Ionicons name={iconName} size={16} color={iconColor} />
                          <Body
                            size="sm"
                            weight={isSelected ? "semibold" : "regular"}
                          >
                            {cat.name}
                          </Body>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              )}

              <Label
                weight="semibold"
                color={Colors.text.primary}
                style={styles.modalFieldLabel}
              >
                Account <Label color={Colors.text.light}>(optional)</Label>
              </Label>
              <TouchableOpacity
                style={styles.dropdownTrigger}
                onPress={() => {
                  setAccountDropdownOpen((prev) => !prev);
                  setCategoryDropdownOpen(false);
                  setIncomeCategoryDropdownOpen(false);
                }}
              >
                <View style={styles.dropdownTriggerLeft}>
                  <Ionicons name="wallet-outline" size={18} color={Colors.primary} />
                  <Body size="md">
                    {selectedAccount ? formatAccountName(selectedAccount.name) : "Select account"}
                  </Body>
                </View>
                <Ionicons
                  name={accountDropdownOpen ? "chevron-up" : "chevron-down"}
                  size={18}
                  color={Colors.text.secondary}
                />
              </TouchableOpacity>
              {accountDropdownOpen && (
                <View style={styles.dropdownPanel}>
                  <ScrollView style={styles.dropdownList} nestedScrollEnabled keyboardShouldPersistTaps="handled">
                    {accounts.map((account) => {
                      const isSelected = selectedAccount?.id === account.id;
                      return (
                        <TouchableOpacity
                          key={account.id}
                          style={[styles.dropdownItem, isSelected && styles.dropdownItemActive]}
                          onPress={() => {
                            setSelectedAccount(account);
                            setAccountDropdownOpen(false);
                          }}
                        >
                          <Ionicons name="wallet-outline" size={16} color={Colors.primary} />
                          <Body size="sm" weight={isSelected ? "semibold" : "regular"}>
                            {formatAccountName(account.name)}
                          </Body>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              )}

              <Label
                weight="semibold"
                color={Colors.text.primary}
                style={styles.modalFieldLabel}
              >
                Income type <Label color={Colors.text.light}>(optional)</Label>
              </Label>
              <TouchableOpacity
                style={styles.dropdownTrigger}
                onPress={() => {
                  setIncomeCategoryDropdownOpen((prev) => !prev);
                  setCategoryDropdownOpen(false);
                  setAccountDropdownOpen(false);
                }}
              >
                <View style={styles.dropdownTriggerLeft}>
                  <Ionicons name="cash-outline" size={18} color={Colors.status.success} />
                  <Body size="md">
                    {selectedIncomeCategory ? selectedIncomeCategory.name : "Select income type"}
                  </Body>
                </View>
                <Ionicons
                  name={incomeCategoryDropdownOpen ? "chevron-up" : "chevron-down"}
                  size={18}
                  color={Colors.text.secondary}
                />
              </TouchableOpacity>
              {incomeCategoryDropdownOpen && (
                <View style={styles.dropdownPanel}>
                  <ScrollView style={styles.dropdownList} nestedScrollEnabled keyboardShouldPersistTaps="handled">
                    <TouchableOpacity
                      style={[styles.dropdownItem, !selectedIncomeCategory && styles.dropdownItemActive]}
                      onPress={() => {
                        setSelectedIncomeCategory(null);
                        setIncomeCategoryDropdownOpen(false);
                      }}
                    >
                      <Body size="sm" weight={!selectedIncomeCategory ? "semibold" : "regular"}>None</Body>
                    </TouchableOpacity>
                    {incomeCategories.map((cat) => {
                      const isSelected = selectedIncomeCategory?.id === cat.id;
                      return (
                        <TouchableOpacity
                          key={cat.id}
                          style={[styles.dropdownItem, isSelected && styles.dropdownItemActive]}
                          onPress={() => {
                            setSelectedIncomeCategory(cat);
                            setIncomeCategoryDropdownOpen(false);
                          }}
                        >
                          <Ionicons name="pricetag-outline" size={16} color={Colors.status.success} />
                          <Body size="sm" weight={isSelected ? "semibold" : "regular"}>
                            {cat.name}
                          </Body>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              )}

              <Label
                weight="semibold"
                color={Colors.text.primary}
                style={styles.modalFieldLabel}
              >
                Amount (MWK)
              </Label>
              <TextInput
                style={styles.modalInput}
                placeholder="0.00"
                placeholderTextColor={Colors.text.light}
                keyboardType="decimal-pad"
                value={budgetAmount}
                onChangeText={setBudgetAmount}
              />

              {budgetError ? (
                <View style={styles.errorRow}>
                  <Ionicons
                    name="alert-circle-outline"
                    size={14}
                    color={Colors.status.danger}
                  />
                  <Body size="sm" color={Colors.status.danger}>
                    {budgetError}
                  </Body>
                </View>
              ) : null}

              <TouchableOpacity
                style={styles.modalSaveBtn}
                onPress={handleAddBudget}
              >
                <Body size="md" weight="semibold" color={Colors.text.inverse}>
                  Save Budget
                </Body>
              </TouchableOpacity>
      </BottomSheet>
    </SafeAreaView>
  );
}

