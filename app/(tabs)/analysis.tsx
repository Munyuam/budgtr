import { Body, Heading, Label } from "@/components/Text";
import { DonutChart } from "@/components/DonutChart";
import { Colors } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AnalysisStyles as styles } from "@/styles/Analysis.styles";

type AnalysisTransaction = {
  id: string;
  category: string;
  amount: number;
  type: "income" | "expense";
};

type CategoryTotal = {
  label: string;
  value: number;
};

type CategoryBreakdown = CategoryTotal & {
  percent: number;
  color: string;
};

const INCOME_COLORS = [
  "#1B4332",
  "#2D6A4F",
  "#40916C",
  "#52796F",
  "#3A5A40",
  "#588157",
];

const EXPENSE_COLORS = [
  Colors.status.danger,
  "#D97706",
  "#C2410C",
  "#F4A261",
  "#EA8C55",
  "#E29578",
];

const formatMoney = (value: number) =>
  `MWK ${Math.round(value).toLocaleString()}`;

const formatCompactMoney = (value: number) => {
  if (value >= 1000000) {
    return `MWK ${(value / 1000000).toFixed(1)}M`;
  }

  if (value >= 1000) {
    return `MWK ${(value / 1000).toFixed(value >= 10000 ? 0 : 1)}k`;
  }

  return `MWK ${Math.round(value)}`;
};

const groupByCategory = (
  transactions: AnalysisTransaction[],
): CategoryTotal[] => {
  const totals = new Map<string, number>();

  transactions.forEach((transaction) => {
    totals.set(
      transaction.category,
      (totals.get(transaction.category) || 0) + transaction.amount,
    );
  });

  return Array.from(totals, ([label, value]) => ({ label, value })).sort(
    (a, b) => b.value - a.value,
  );
};

const collapseCategories = (items: CategoryTotal[], limit: number) => {
  if (items.length <= limit) {
    return items;
  }

  const topItems = items.slice(0, limit);
  const otherValue = items
    .slice(limit)
    .reduce((sum, item) => sum + item.value, 0);

  return [...topItems, { label: "Other", value: otherValue }];
};

const withChartDetails = (
  items: CategoryTotal[],
  total: number,
  colors: string[],
): CategoryBreakdown[] =>
  items.map((item, index) => ({
    ...item,
    percent: total > 0 ? (item.value / total) * 100 : 0,
    color: colors[index % colors.length],
  }));

export default function Analysis() {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<AnalysisTransaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const hasLoadedRef = useRef(false);

  const fetchTransactions = useCallback(async () => {
    if (!user) {
      setIsLoading(false);
      return;
    }

    if (!hasLoadedRef.current) {
      setIsLoading(true);
    }

    const { data, error } = await supabase
      .from("bgtr_transactions")
      .select(
        `
        id,
        amount,
        type,
        transaction_date,
        bgtr_categories(name)
      `,
      )
      .eq("user_id", user.id)
      .order("transaction_date", { ascending: false })
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching analysis data:", error);
      setHasError(true);
      setIsLoading(false);
      return;
    }

    const mapped: AnalysisTransaction[] = (data || [])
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
          category: categoryName || "Uncategorized",
          amount: Number(row.amount) || 0,
          type: row.type === "income" ? "income" : "expense",
        };
      })
      .filter((transaction) => transaction.amount > 0);

    setTransactions(mapped);
    setHasError(false);
    hasLoadedRef.current = true;
    setIsLoading(false);
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      void fetchTransactions();
    }, [fetchTransactions]),
  );

  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel(`analysis-transactions-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "bgtr_transactions",
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          void fetchTransactions();
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [user, fetchTransactions]);

  const analysis = useMemo(() => {
    const expenses = transactions.filter(
      (transaction) => transaction.type === "expense",
    );
    const incomes = transactions.filter(
      (transaction) => transaction.type === "income",
    );

    const totalExpenses = expenses.reduce(
      (sum, transaction) => sum + transaction.amount,
      0,
    );
    const totalIncome = incomes.reduce(
      (sum, transaction) => sum + transaction.amount,
      0,
    );

    return {
      totalExpenses,
      totalIncome,
      netBalance: totalIncome - totalExpenses,
      overview: [
        {
          label: "Income",
          value: totalIncome,
          color: INCOME_COLORS[0],
        },
        {
          label: "Expenses",
          value: totalExpenses,
          color: EXPENSE_COLORS[0],
        },
      ].filter((slice) => slice.value > 0),
      expenseBreakdown: withChartDetails(
        collapseCategories(groupByCategory(expenses), 5),
        totalExpenses,
        EXPENSE_COLORS,
      ),
      incomeBreakdown: withChartDetails(
        collapseCategories(groupByCategory(incomes), 4),
        totalIncome,
        INCOME_COLORS,
      ),
    };
  }, [transactions]);

  const netValue =
    analysis.netBalance >= 0
      ? formatCompactMoney(analysis.netBalance)
      : `-${formatCompactMoney(Math.abs(analysis.netBalance))}`;

  const hasTransactions = transactions.length > 0;

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <Heading size="lg" weight="semibold">
            Spending Analysis
          </Heading>
          <View style={styles.liveBadge}>
            <View style={styles.liveDot} />
            <Label weight="semibold" color={Colors.status.success}>
              Live
            </Label>
          </View>
        </View>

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
              onPress={() => void fetchTransactions()}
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
                Overview
              </Heading>

              <View style={styles.donutWrap}>
                <DonutChart
                  data={analysis.overview}
                  size={180}
                  strokeWidth={26}
                  centerLabel="Balance"
                  centerValue={netValue}
                />

                <View style={styles.legend}>
                  {analysis.overview.map((item) => (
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
                      <Body size="sm" weight="semibold">
                        {formatMoney(item.value)}
                      </Body>
                    </View>
                  ))}
                </View>
              </View>
            </View>

            <View style={styles.card}>
              <Heading size="md" weight="semibold">
                Expenses
              </Heading>

              {analysis.expenseBreakdown.length > 0 ? (
                analysis.expenseBreakdown.map((item) => (
                  <View key={item.label} style={styles.breakdownRow}>
                    <View style={styles.breakdownHeader}>
                      <Body
                        size="sm"
                        weight="semibold"
                        style={styles.breakdownLabel}
                        numberOfLines={1}
                      >
                        {item.label}
                      </Body>
                      <Body size="sm" weight="semibold">
                        {formatMoney(item.value)}
                      </Body>
                    </View>
                    <View style={styles.progressTrack}>
                      <View
                        style={[
                          styles.progressFill,
                          {
                            width: `${Math.min(100, item.percent)}%` as any,
                            backgroundColor: item.color,
                          },
                        ]}
                      />
                    </View>
                  </View>
                ))
              ) : (
                <View style={styles.miniEmpty}>
                  <Label color={Colors.text.secondary}>No expenses yet.</Label>
                </View>
              )}
            </View>

            <View style={styles.card}>
              <Heading size="md" weight="semibold">
                Income
              </Heading>

              {analysis.incomeBreakdown.length > 0 ? (
                analysis.incomeBreakdown.map((item) => (
                  <View key={item.label} style={styles.breakdownRow}>
                    <View style={styles.breakdownHeader}>
                      <Body
                        size="sm"
                        weight="semibold"
                        style={styles.breakdownLabel}
                        numberOfLines={1}
                      >
                        {item.label}
                      </Body>
                      <Body size="sm" weight="semibold">
                        {formatMoney(item.value)}
                      </Body>
                    </View>
                    <View style={styles.progressTrack}>
                      <View
                        style={[
                          styles.progressFill,
                          {
                            width: `${Math.min(100, item.percent)}%` as any,
                            backgroundColor: item.color,
                          },
                        ]}
                      />
                    </View>
                  </View>
                ))
              ) : (
                <View style={styles.miniEmpty}>
                  <Label color={Colors.text.secondary}>No income yet.</Label>
                </View>
              )}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
