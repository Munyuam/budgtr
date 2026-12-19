import { Body, Heading, Label } from "@/components/Text";
import { BottomSheet } from "@/components/BottomSheet";
import { DonutChart } from "@/components/DonutChart";
import { TransactionDateField } from "@/components/TransactionDateField";
import { Colors } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { Account } from "@/data/types";
import {
  fetchAccounts,
  formatAccountName,
  pickDefaultAccount,
} from "@/lib/accounts";
import { supabase } from "@/lib/supabase";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AnalysisStyles as styles } from "@/styles/Analysis.styles";

type IoniconsName = React.ComponentProps<typeof Ionicons>["name"];

type AnalysisTransaction = {
  id: string;
  accountId: string | null;
  category: string;
  description: string;
  amount: number;
  type: "income" | "expense";
  transaction_date: string;
};

type AllocationKind = "budget" | "savings" | "investment";

type AnalysisAllocation = {
  id: string;
  kind: AllocationKind;
  targetId: string;
  targetName: string;
  amount: number;
  incomeId: string;
  incomeLabel: string;
  incomeDate: string;
};

type AnalysisInvestment = {
  id: string;
  name: string;
  type: string;
  date: string;
  value: number;
  allocated: number;
};

const INVESTMENT_TYPES = [
  "Stock",
  "Shares",
  "Bond",
  "Crypto",
  "Bank Savings",
  "Group",
  "Land/Property",
  "Managed",
  "Digital",
  "Retirement",
  "Business",
  "Other",
];

// Single scheme for all accounts.
const FLOW = {
  expenses: { label: "Expenses", color: Colors.status.danger },
  budget: { label: "Budget alloc.", color: Colors.status.warning },
  savings: { label: "Savings alloc.", color: Colors.accent },
  investment: { label: "Investment alloc.", color: "#C97B2A" },
  available: { label: "Available", color: Colors.status.success },
} as const;

const ALLOCATION_META: Record<
  AllocationKind,
  { label: string; color: string; icon: IoniconsName }
> = {
  budget: { label: FLOW.budget.label, color: FLOW.budget.color, icon: "wallet-outline" },
  savings: { label: FLOW.savings.label, color: FLOW.savings.color, icon: "save-outline" },
  investment: {
    label: FLOW.investment.label,
    color: FLOW.investment.color,
    icon: "trending-up-outline",
  },
};

const INVESTMENT_ICONS: Record<string, IoniconsName> = {
  Stock: "trending-up",
  Shares: "trending-up",
  Bond: "ribbon-outline",
  Crypto: "logo-bitcoin",
  "Bank Savings": "business-outline",
  Group: "people-outline",
  "Land/Property": "home-outline",
  Managed: "briefcase-outline",
  Digital: "phone-portrait-outline",
  Retirement: "hourglass-outline",
  Business: "storefront-outline",
};

const formatCompactMoney = (value: number) => {
  if (value >= 1000000) {
    return `MWK ${(value / 1000000).toFixed(1)}M`;
  }

  if (value >= 1000) {
    return `MWK ${(value / 1000).toFixed(value >= 10000 ? 0 : 1)}k`;
  }

  return `MWK ${Math.round(value)}`;
};

export default function Analysis() {
  const { user } = useAuth();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(
    null,
  );
  const [transactions, setTransactions] = useState<AnalysisTransaction[]>([]);
  const [allocations, setAllocations] = useState<AnalysisAllocation[]>([]);
  const [investments, setInvestments] = useState<AnalysisInvestment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [investmentModalVisible, setInvestmentModalVisible] = useState(false);
  const [editingInvestment, setEditingInvestment] =
    useState<AnalysisInvestment | null>(null);
  const [investmentName, setInvestmentName] = useState("");
  const [investmentAmount, setInvestmentAmount] = useState("");
  const [investmentType, setInvestmentType] = useState("Stock");
  const [investmentDate, setInvestmentDate] = useState(new Date());
  const [investmentError, setInvestmentError] = useState("");
  const [savingInvestment, setSavingInvestment] = useState(false);
  const [allocationPage, setAllocationPage] = useState(0);
  const [expensePage, setExpensePage] = useState(0);
  const [investmentPage, setInvestmentPage] = useState(0);
  const hasLoadedRef = useRef(false);

  const loadAccountsData = useCallback(async () => {
    if (!user) {
      setAccounts([]);
      setSelectedAccountId(null);
      return;
    }

    const data = await fetchAccounts(user.id);
    setAccounts(data);
    setSelectedAccountId((current) => {
      if (current && data.some((account) => account.id === current)) {
        return current;
      }

      return pickDefaultAccount(data)?.id ?? null;
    });
  }, [user]);

  const fetchAnalysisData = useCallback(async () => {
    if (!user) {
      setIsLoading(false);
      return;
    }

    if (!hasLoadedRef.current) {
      setIsLoading(true);
    }

    const [txRes, allocRes, budgetsRes, goalsRes, investmentsRes, categoriesRes] =
      await Promise.all([
        supabase
          .from("bgtr_transactions")
          .select(
            `
            id,
            amount,
            type,
            account_id,
            description,
            transaction_date,
            created_at,
            bgtr_categories(name)
          `,
          )
          .eq("user_id", user.id)
          .order("transaction_date", { ascending: false })
          .order("created_at", { ascending: false }),
        supabase
          .from("bgtr_income_allocations")
          .select(
            "id, income_id, budget_id, goal_id, investment_id, amount",
          )
          .eq("user_id", user.id),
        supabase
          .from("bgtr_budgets")
          .select("id, name, category_id")
          .eq("user_id", user.id),
        supabase
          .from("bgtr_savings_goals")
          .select("id, name")
          .eq("user_id", user.id),
        supabase
          .from("bgtr_investments")
          .select("id, name, type, amount, date")
          .eq("user_id", user.id),
        supabase.from("bgtr_categories").select("id, name"),
      ]);

    if (txRes.error || allocRes.error) {
      console.error("Error fetching analysis data:", txRes.error || allocRes.error);
      setHasError(true);
      setIsLoading(false);
      return;
    }

    if (budgetsRes.error || goalsRes.error || investmentsRes.error) {
      console.error(
        "Error fetching allocation targets:",
        budgetsRes.error || goalsRes.error || investmentsRes.error,
      );
    }

    const categoryNameById = new Map<string, string>(
      (categoriesRes.data || []).map((row: any) => [row.id, row.name]),
    );

    const mappedTransactions: AnalysisTransaction[] = (txRes.data || [])
      .map((row): AnalysisTransaction => {
        const categoryRelation = row.bgtr_categories as
          | { name?: string }[]
          | { name?: string }
          | null;
        const categoryName = Array.isArray(categoryRelation)
          ? categoryRelation[0]?.name
          : categoryRelation?.name;

        return {
          id: row.id,
          accountId: row.account_id ?? null,
          category: categoryName || "Uncategorized",
          description: (row.description || "").trim(),
          amount: Number(row.amount) || 0,
          type: row.type === "income" ? "income" : "expense",
          transaction_date: row.transaction_date,
        };
      })
      .filter((transaction) => transaction.amount > 0);

    const transactionById = new Map(
      mappedTransactions.map((transaction) => [transaction.id, transaction]),
    );

    const budgetNameById = new Map<string, string>(
      (budgetsRes.data || []).map((row: any) => [
        row.id,
        row.name?.trim() || categoryNameById.get(row.category_id) || "Budget",
      ]),
    );
    const goalNameById = new Map<string, string>(
      (goalsRes.data || []).map((row: any) => [row.id, row.name || "Savings"]),
    );
    const investmentById = new Map<string, any>(
      (investmentsRes.data || []).map((row: any) => [row.id, row]),
    );

    const mappedAllocations: AnalysisAllocation[] = [];
    (allocRes.data || []).forEach((row: any) => {
      const income = transactionById.get(row.income_id);
      if (!income || income.type !== "income") return;

      let kind: AllocationKind;
      let targetId: string;
      let targetName: string;

      if (row.budget_id) {
        kind = "budget";
        targetId = row.budget_id;
        targetName = budgetNameById.get(targetId) || "Budget";
      } else if (row.goal_id) {
        kind = "savings";
        targetId = row.goal_id;
        targetName = goalNameById.get(targetId) || "Savings";
      } else if (row.investment_id) {
        kind = "investment";
        targetId = row.investment_id;
        targetName = investmentById.get(targetId)?.name || "Investment";
      } else {
        return;
      }

      mappedAllocations.push({
        id: row.id,
        kind,
        targetId,
        targetName,
        amount: Number(row.amount) || 0,
        incomeId: income.id,
        incomeLabel: income.description || income.category,
        incomeDate: income.transaction_date.split("T")[0],
      });
    });

    const allocatedByInvestment = new Map<string, number>();
    mappedAllocations
      .filter((allocation) => allocation.kind === "investment")
      .forEach((allocation) => {
        allocatedByInvestment.set(
          allocation.targetId,
          (allocatedByInvestment.get(allocation.targetId) || 0) +
            allocation.amount,
        );
      });

    const mappedInvestments: AnalysisInvestment[] = Array.from(
      investmentById.values(),
    )
      .map((row: any) => ({
        id: row.id,
        name: row.name || "Investment",
        type: row.type || "Other",
        date: row.date || "",
        value: Number(row.amount) || 0,
        allocated: allocatedByInvestment.get(row.id) || 0,
      }))
      .filter((investment) => investment.allocated > 0)
      .sort((a, b) => b.allocated - a.allocated);

    setTransactions(mappedTransactions);
    setAllocations(mappedAllocations);
    setInvestments(mappedInvestments);
    setHasError(false);
    hasLoadedRef.current = true;
    setIsLoading(false);
  }, [user]);

  useEffect(() => {
    void loadAccountsData();
  }, [loadAccountsData]);

  useFocusEffect(
    useCallback(() => {
      void fetchAnalysisData();
    }, [fetchAnalysisData]),
  );

  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel(`analysis-data-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "bgtr_transactions",
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          void fetchAnalysisData();
        },
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "bgtr_income_allocations",
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          void fetchAnalysisData();
        },
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "bgtr_investments",
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          void fetchAnalysisData();
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [user, fetchAnalysisData]);

  const scopedTransactions = useMemo(
    () =>
      selectedAccountId
        ? transactions.filter(
            (transaction) => transaction.accountId === selectedAccountId,
          )
        : transactions,
    [transactions, selectedAccountId],
  );

  const scopedAllocations = useMemo(() => {
    if (!selectedAccountId) return allocations;

    const incomeIds = new Set(
      scopedTransactions.map((transaction) => transaction.id),
    );

    return allocations.filter((allocation) => incomeIds.has(allocation.incomeId));
  }, [allocations, scopedTransactions, selectedAccountId]);

  const scopedInvestments = useMemo(() => {
    const investmentIds = new Set(
      scopedAllocations
        .filter((allocation) => allocation.kind === "investment")
        .map((allocation) => allocation.targetId),
    );

    return investments.filter((investment) => investmentIds.has(investment.id));
  }, [investments, scopedAllocations]);

  const analysis = useMemo(() => {
    const expenses = scopedTransactions.filter(
      (transaction) => transaction.type === "expense",
    );
    const totalExpenses = expenses.reduce(
      (sum, transaction) => sum + transaction.amount,
      0,
    );
    const totalIncome = scopedTransactions
      .filter((transaction) => transaction.type === "income")
      .reduce((sum, transaction) => sum + transaction.amount, 0);

    const totalsByKind = scopedAllocations.reduce(
      (totals, allocation) => {
        totals[allocation.kind] += allocation.amount;
        return totals;
      },
      { budget: 0, savings: 0, investment: 0 } as Record<
        AllocationKind,
        number
      >,
    );

    const totalAllocations =
      totalsByKind.budget + totalsByKind.savings + totalsByKind.investment;
    const left = totalIncome - totalExpenses - totalAllocations;

    return {
      totalExpenses,
      totalIncome,
      totalAllocations,
      left,
      recentExpenses: expenses,
      flowSlices: [
        { label: FLOW.expenses.label, value: totalExpenses, color: FLOW.expenses.color },
        { label: FLOW.budget.label, value: totalsByKind.budget, color: FLOW.budget.color },
        { label: FLOW.savings.label, value: totalsByKind.savings, color: FLOW.savings.color },
        { label: FLOW.investment.label, value: totalsByKind.investment, color: FLOW.investment.color },
        { label: FLOW.available.label, value: Math.max(0, left), color: FLOW.available.color },
      ].filter((slice) => slice.value > 0),
    };
  }, [scopedTransactions, scopedAllocations]);

  const netValue =
    analysis.left >= 0
      ? formatCompactMoney(analysis.left)
      : `-${formatCompactMoney(Math.abs(analysis.left))}`;

  const pageSize = 8;
  const allocationPages = Math.max(1, Math.ceil(scopedAllocations.length / pageSize));
  const expensePages = Math.max(1, Math.ceil(analysis.recentExpenses.length / pageSize));
  const investmentPages = Math.max(1, Math.ceil(scopedInvestments.length / pageSize));
  const safeAllocationPage = Math.min(allocationPage, allocationPages - 1);
  const safeExpensePage = Math.min(expensePage, expensePages - 1);
  const safeInvestmentPage = Math.min(investmentPage, investmentPages - 1);
  const pagedAllocations = scopedAllocations.slice(
    safeAllocationPage * pageSize,
    safeAllocationPage * pageSize + pageSize,
  );
  const pagedExpenses = analysis.recentExpenses.slice(
    safeExpensePage * pageSize,
    safeExpensePage * pageSize + pageSize,
  );
  const pagedInvestments = scopedInvestments.slice(
    safeInvestmentPage * pageSize,
    safeInvestmentPage * pageSize + pageSize,
  );

  useEffect(() => {
    setAllocationPage(0);
    setExpensePage(0);
    setInvestmentPage(0);
  }, [selectedAccountId]);

  const hasTransactions = scopedTransactions.length > 0;

  const closeInvestmentModal = () => {
    setInvestmentModalVisible(false);
    setEditingInvestment(null);
    setInvestmentName("");
    setInvestmentAmount("");
    setInvestmentType("Stock");
    setInvestmentDate(new Date());
    setInvestmentError("");
  };

  const openInvestmentEdit = (investment: AnalysisInvestment) => {
    const parsedDate = new Date(investment.date);
    setEditingInvestment(investment);
    setInvestmentName(investment.name);
    setInvestmentAmount(String(investment.value));
    setInvestmentType(
      INVESTMENT_TYPES.includes(investment.type) ? investment.type : "Other",
    );
    setInvestmentDate(
      Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate,
    );
    setInvestmentError("");
    setInvestmentModalVisible(true);
  };

  const saveInvestment = async () => {
    if (!user || !editingInvestment || savingInvestment) return;

    const parsedAmount = parseFloat(investmentAmount);
    if (!investmentName.trim()) {
      setInvestmentError("Name required");
      return;
    }
    if (Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      setInvestmentError("Enter a valid amount");
      return;
    }

    setSavingInvestment(true);

    const { error } = await supabase
      .from("bgtr_investments")
      .update({
        name: investmentName.trim(),
        type: investmentType,
        amount: parsedAmount,
        date: investmentDate.toISOString().split("T")[0],
      })
      .eq("id", editingInvestment.id)
      .eq("user_id", user.id);

    setSavingInvestment(false);

    if (error) {
      console.error("Error updating investment:", error);
      setInvestmentError("Could not save");
      return;
    }

    closeInvestmentModal();
    await fetchAnalysisData();
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Heading size="lg" weight="semibold">
          Spending Analysis
        </Heading>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.accountRow}
          contentContainerStyle={styles.accountRowContent}
        >
          <TouchableOpacity
            style={[
              styles.accountChip,
              selectedAccountId === null && styles.accountChipActive,
            ]}
            onPress={() => setSelectedAccountId(null)}
            activeOpacity={0.8}
          >
            <Label
              weight="semibold"
              color={
                selectedAccountId === null
                  ? Colors.text.inverse
                  : Colors.text.secondary
              }
            >
              All
            </Label>
          </TouchableOpacity>

          {accounts.map((account) => {
            const active = account.id === selectedAccountId;
            return (
              <TouchableOpacity
                key={account.id}
                style={[
                  styles.accountChip,
                  active && styles.accountChipActive,
                ]}
                onPress={() => setSelectedAccountId(account.id)}
                activeOpacity={0.8}
              >
                <Label
                  weight="semibold"
                  color={
                    active ? Colors.text.inverse : Colors.text.secondary
                  }
                  numberOfLines={1}
                  style={styles.accountChipText}
                >
                  {formatAccountName(account.name)}
                </Label>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Label color={Colors.text.secondary}>Loading...</Label>
          </View>
        ) : hasError && !hasTransactions ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIcon}>
              <Ionicons
                name="cloud-offline-outline"
                size={32}
                color={Colors.primary}
              />
            </View>
            <Heading size="md" weight="semibold">
              Could not load analysis
            </Heading>
            <TouchableOpacity
              style={styles.emptyButton}
              onPress={() => {
                void fetchAnalysisData();
                void loadAccountsData();
              }}
              activeOpacity={0.8}
            >
              <Body size="sm" weight="semibold" color={Colors.text.inverse}>
                Try again
              </Body>
            </TouchableOpacity>
          </View>
        ) : !hasTransactions ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIcon}>
              <Ionicons
                name="bar-chart-outline"
                size={32}
                color={Colors.primary}
              />
            </View>
            <Heading size="md" weight="semibold">
              No data yet
            </Heading>
            <TouchableOpacity
              style={styles.emptyButton}
              onPress={() => router.push("/(tabs)/addExpense")}
              activeOpacity={0.8}
            >
              <Body size="sm" weight="semibold" color={Colors.text.inverse}>
                Add transaction
              </Body>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={styles.card}>
              <Heading size="md" weight="semibold">
                Cash flow
              </Heading>

              <View style={styles.donutWrap}>
                <DonutChart
                  data={analysis.flowSlices}
                  size={168}
                  strokeWidth={24}
                  centerLabel="Available"
                  centerValue={netValue}
                />

                <View style={styles.legend}>
                  <View style={styles.legendRow}>
                    <View
                      style={[
                        styles.legendDot,
                        { backgroundColor: Colors.text.secondary },
                      ]}
                    />
                    <Body
                      size="sm"
                      weight="semibold"
                      style={styles.legendLabel}
                      numberOfLines={1}
                    >
                      Total revenue
                    </Body>
                    <Body size="sm" weight="semibold">
                      {formatCompactMoney(analysis.totalIncome)}
                    </Body>
                  </View>
                  {analysis.flowSlices.map((item) => {
                    const isDeduction = item.label !== FLOW.available.label;
                    return (
                      <View key={item.label} style={styles.legendRow}>
                        <View
                          style={[
                            styles.legendDot,
                            { backgroundColor: item.color },
                          ]}
                        />
                        <Body
                          size="sm"
                          weight="semibold"
                          style={styles.legendLabel}
                          numberOfLines={1}
                        >
                          {item.label}
                        </Body>
                        <Body
                          size="sm"
                          weight="semibold"
                          color={isDeduction ? item.color : Colors.text.primary}
                        >
                          {isDeduction ? "-" : ""}
                          {formatCompactMoney(item.value)}
                        </Body>
                      </View>
                    );
                  })}
                </View>
              </View>
            </View>

            {scopedAllocations.length > 0 && (
              <View style={styles.card}>
                <Heading size="md" weight="semibold">
                  Allocations
                </Heading>

                {scopedAllocations.map((allocation) => {
                  const meta = ALLOCATION_META[allocation.kind];
                  return (
                    <View
                      key={allocation.id}
                      style={styles.allocationRow}
                    >
                      <View
                        style={[
                          styles.allocationIcon,
                          { backgroundColor: meta.color + "15" },
                        ]}
                      >
                        <Ionicons
                          name={meta.icon}
                          size={18}
                          color={meta.color}
                        />
                      </View>

                      <View style={styles.allocationContent}>
                        <Body size="sm" weight="semibold" numberOfLines={1}>
                          {allocation.targetName}
                        </Body>
                        <Label
                          color={Colors.text.secondary}
                          numberOfLines={1}
                        >
                          {allocation.incomeLabel} · {allocation.incomeDate}
                        </Label>
                      </View>

                      <View style={styles.allocationRight}>
                        <Body size="sm" weight="semibold" numberOfLines={1}>
                          {formatCompactMoney(allocation.amount)}
                        </Body>
                        <Label color={meta.color} weight="semibold">
                          {meta.label}
                        </Label>
                      </View>

                    </View>
                  );
                })}
                {allocationPages > 1 && (
                  <View style={styles.pagerRow}>
                    <TouchableOpacity
                      style={[styles.pagerBtn, safeAllocationPage === 0 && styles.pagerBtnDisabled]}
                      onPress={() => setAllocationPage((p) => Math.max(0, p - 1))}
                      disabled={safeAllocationPage === 0}
                    >
                      <Label color={Colors.primary} weight="semibold">Prev</Label>
                    </TouchableOpacity>
                    <Label color={Colors.text.secondary}>{safeAllocationPage + 1}/{allocationPages}</Label>
                    <TouchableOpacity
                      style={[styles.pagerBtn, safeAllocationPage >= allocationPages - 1 && styles.pagerBtnDisabled]}
                      onPress={() => setAllocationPage((p) => Math.min(allocationPages - 1, p + 1))}
                      disabled={safeAllocationPage >= allocationPages - 1}
                    >
                      <Label color={Colors.primary} weight="semibold">Next</Label>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )}

            {analysis.recentExpenses.length > 0 && (
              <View style={styles.card}>
                <Heading size="md" weight="semibold">
                  Expenses
                </Heading>

                {pagedExpenses.map((expense) => (
                  <View
                    key={expense.id}
                    style={styles.expenseRow}
                  >
                    <View style={[styles.expenseIcon, { backgroundColor: FLOW.expenses.color + "15" }]}>
                      <Ionicons
                        name="arrow-up-outline"
                        size={18}
                        color={FLOW.expenses.color}
                      />
                    </View>

                    <View style={styles.expenseContent}>
                      <Body size="sm" weight="semibold" numberOfLines={1}>
                        {expense.description || expense.category}
                      </Body>
                      <Label color={Colors.text.secondary} numberOfLines={1}>
                        {expense.category} · {expense.transaction_date.split("T")[0]}
                      </Label>
                    </View>

                    <View style={styles.expenseRight}>
                      <Body size="sm" weight="semibold" numberOfLines={1}>
                        {formatCompactMoney(expense.amount)}
                      </Body>
                    </View>
                  </View>
                ))}
                {expensePages > 1 && (
                  <View style={styles.pagerRow}>
                    <TouchableOpacity
                      style={[styles.pagerBtn, safeExpensePage === 0 && styles.pagerBtnDisabled]}
                      onPress={() => setExpensePage((p) => Math.max(0, p - 1))}
                      disabled={safeExpensePage === 0}
                    >
                      <Label color={Colors.primary} weight="semibold">Prev</Label>
                    </TouchableOpacity>
                    <Label color={Colors.text.secondary}>{safeExpensePage + 1}/{expensePages}</Label>
                    <TouchableOpacity
                      style={[styles.pagerBtn, safeExpensePage >= expensePages - 1 && styles.pagerBtnDisabled]}
                      onPress={() => setExpensePage((p) => Math.min(expensePages - 1, p + 1))}
                      disabled={safeExpensePage >= expensePages - 1}
                    >
                      <Label color={Colors.primary} weight="semibold">Next</Label>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )}

            {scopedInvestments.length > 0 && (
              <View style={styles.card}>
                <Heading size="md" weight="semibold">
                  Investments
                </Heading>

                {pagedInvestments.map((investment) => (
                  <TouchableOpacity
                    key={investment.id}
                    style={styles.investmentRow}
                    onPress={() => openInvestmentEdit(investment)}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.investmentIcon, { backgroundColor: ALLOCATION_META.investment.color + "15" }]}>
                      <Ionicons
                        name={
                          INVESTMENT_ICONS[investment.type] ||
                          "briefcase-outline"
                        }
                        size={18}
                        color={ALLOCATION_META.investment.color}
                      />
                    </View>

                    <View style={styles.investmentContent}>
                      <Body size="sm" weight="semibold" numberOfLines={1}>
                        {investment.name}
                      </Body>
                      <Label
                        color={Colors.text.secondary}
                        numberOfLines={1}
                      >
                        {investment.type} · {investment.date}
                      </Label>
                    </View>

                    <View style={styles.investmentRight}>
                      <Body size="sm" weight="semibold" numberOfLines={1}>
                        {formatCompactMoney(investment.allocated)}
                      </Body>
                      <Label color={Colors.text.light}>Value</Label>
                    </View>

                  </TouchableOpacity>
                ))}
                {investmentPages > 1 && (
                  <View style={styles.pagerRow}>
                    <TouchableOpacity
                      style={[styles.pagerBtn, safeInvestmentPage === 0 && styles.pagerBtnDisabled]}
                      onPress={() => setInvestmentPage((p) => Math.max(0, p - 1))}
                      disabled={safeInvestmentPage === 0}
                    >
                      <Label color={Colors.primary} weight="semibold">Prev</Label>
                    </TouchableOpacity>
                    <Label color={Colors.text.secondary}>{safeInvestmentPage + 1}/{investmentPages}</Label>
                    <TouchableOpacity
                      style={[styles.pagerBtn, safeInvestmentPage >= investmentPages - 1 && styles.pagerBtnDisabled]}
                      onPress={() => setInvestmentPage((p) => Math.min(investmentPages - 1, p + 1))}
                      disabled={safeInvestmentPage >= investmentPages - 1}
                    >
                      <Label color={Colors.primary} weight="semibold">Next</Label>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )}

          </>
        )}
      </ScrollView>

      <BottomSheet
        visible={investmentModalVisible}
        onClose={closeInvestmentModal}
        animationType="slide"
        overlayStyle={styles.modalOverlay}
        sheetStyle={styles.modalSheet}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.modalContent}
        >
          <View style={styles.modalHeader}>
            <Heading size="md" weight="semibold">
              Edit investment
            </Heading>
            <TouchableOpacity onPress={closeInvestmentModal}>
              <Ionicons
                name="close"
                size={22}
                color={Colors.text.primary}
              />
            </TouchableOpacity>
          </View>

          <View style={styles.modalFieldGroup}>
            <Label weight="semibold" color={Colors.text.primary}>
              Name
            </Label>
            <TextInput
              style={styles.modalInput}
              value={investmentName}
              onChangeText={setInvestmentName}
              placeholder="Investment name"
              placeholderTextColor={Colors.text.light}
            />
          </View>

          <View style={styles.modalFieldGroup}>
            <Label weight="semibold" color={Colors.text.primary}>
              Amount
            </Label>
            <TextInput
              style={styles.modalInput}
              value={investmentAmount}
              onChangeText={setInvestmentAmount}
              keyboardType="decimal-pad"
              placeholder="0.00"
              placeholderTextColor={Colors.text.light}
            />
          </View>

          <TransactionDateField
            value={investmentDate}
            onChange={setInvestmentDate}
            containerStyle={styles.modalFieldGroup}
            inputStyle={styles.modalInput}
          />

          <View style={styles.modalFieldGroup}>
            <Label weight="semibold" color={Colors.text.primary}>
              Type
            </Label>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.typeRow}
            >
              {INVESTMENT_TYPES.map((type) => (
                <TouchableOpacity
                  key={type}
                  style={[
                    styles.typeChip,
                    investmentType === type && styles.typeChipActive,
                  ]}
                  onPress={() => setInvestmentType(type)}
                  activeOpacity={0.8}
                >
                  <Label
                    weight="semibold"
                    color={
                      investmentType === type
                        ? Colors.text.inverse
                        : Colors.text.secondary
                    }
                  >
                    {type}
                  </Label>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {investmentError ? (
            <Body size="sm" color={Colors.status.danger} style={styles.modalError}>
              {investmentError}
            </Body>
          ) : null}

          <TouchableOpacity
            style={styles.modalSaveButton}
            onPress={() => void saveInvestment()}
            disabled={savingInvestment}
            activeOpacity={0.8}
          >
            <Body size="md" weight="semibold" color={Colors.text.inverse}>
              Save
            </Body>
          </TouchableOpacity>
        </ScrollView>
      </BottomSheet>
    </SafeAreaView>
  );
}
