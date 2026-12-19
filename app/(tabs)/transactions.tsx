import { Body, Heading, Label } from "@/components/Text";
import { TransactionItem } from "@/components/TransactionItem";
import { EditTransactionModal } from "@/components/EditTransactionModal";
import { Colors, Spacing } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useState, useCallback, useEffect, useMemo } from "react";
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { File, Paths } from "expo-file-system";
import { supabase } from "@/lib/supabase";
import { fetchAccounts, formatAccountName } from "@/lib/accounts";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { Transaction } from "@/data/types";
import { buildTransactionStatementHtml } from "@/lib/transactionStatement";
import { styles } from "@/styles/transactions.styles";

const CURRENT_YEAR = new Date().getFullYear();
const PAGE_SIZE = 15;

const MONTHS = Array.from({ length: 12 }, (_, month) =>
  new Date(CURRENT_YEAR, month, 1).toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
  }),
);

const groupTransactionsByDate = (transactions: Transaction[]) => {
  const grouped: { [key: string]: Transaction[] } = {};
  transactions.forEach((transaction) => {
    if (!grouped[transaction.date]) {
      grouped[transaction.date] = [];
    }
    grouped[transaction.date].push(transaction);
  });

  // Within each day, show the most recent transaction first.
  Object.values(grouped).forEach((dayTransactions) => {
    dayTransactions.sort(
      (a, b) =>
        new Date(b.transaction_date).getTime() -
        new Date(a.transaction_date).getTime(),
    );
  });

  // Most recent days first.
  return Object.entries(grouped).sort(
    (a, b) => new Date(b[0]).getTime() - new Date(a[0]).getTime(),
  );
};

const formatDateLabel = (dateStr: string) => {
  const date = new Date(dateStr);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";

  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
};

export default function TransactionsScreen() {
  const [monthIndex, setMonthIndex] = useState(new Date().getMonth());
  const currentMonth = MONTHS[monthIndex];
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [totalIncome, setTotalIncome] = useState(0);
  const [totalExpenses, setTotalExpenses] = useState(0);
  const [fabMenuVisible, setFabMenuVisible] = useState(false);
  const [page, setPage] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [editingTransaction, setEditingTransaction] =
    useState<Transaction | null>(null);
  const [accounts, setAccounts] = useState<{ id: string; name: string }[]>([]);
  const [accountFilter, setAccountFilter] = useState<string | null>(null);
  const params = useLocalSearchParams<{ accountId?: string }>();
  const { user } = useAuth();
  const { showToast } = useToast();

  useEffect(() => {
    const paramId = typeof params.accountId === "string" ? params.accountId : "";
    setAccountFilter(paramId ? paramId : null);
  }, [params.accountId]);

  const loadAccounts = useCallback(async () => {
    if (!user) return;

    const data = await fetchAccounts(user.id, { includeArchived: true });
    setAccounts(
      data.map((account) => ({
        id: account.id,
        name: formatAccountName(account.name),
      })),
    );
  }, [user]);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  const fetchTransactions = useCallback(async () => {
    if (!user) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);

    // Month starts at 0 for Jan, monthIndex is 0 for Jan.
    const startDate = new Date(CURRENT_YEAR, monthIndex, 1).toISOString();
    const endDate = new Date(
      CURRENT_YEAR,
      monthIndex + 1,
      0,
      23,
      59,
      59,
    ).toISOString();

    let query = supabase
      .from("bgtr_transactions")
      .select(`
        *,
        bgtr_categories(name)
      `)
      .eq("user_id", user.id)
      .gte("transaction_date", startDate)
      .lte("transaction_date", endDate);

    if (accountFilter) {
      query = query.eq("account_id", accountFilter);
    }

    const { data, error } = await query
      .order("transaction_date", { ascending: false })
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching transactions:", error);
      setIsLoading(false);
      return;
    }

    let income = 0;
    let expenses = 0;

    const sortedRows = [...(data || [])].sort((a, b) => {
      const dateDiff =
        new Date(b.transaction_date).getTime() -
        new Date(a.transaction_date).getTime();

      if (dateDiff !== 0) return dateDiff;

      return (
        new Date(b.created_at ?? b.transaction_date).getTime() -
        new Date(a.created_at ?? a.transaction_date).getTime()
      );
    });

    const incomeIds = sortedRows
      .filter((row) => row.type === "income")
      .map((row) => row.id);

    const allocationsByIncome: Record<string, { savings: number; investments: number; budgets: number }> = {};
    if (incomeIds.length > 0) {
      const { data: allocRows } = await supabase
        .from("bgtr_income_allocations")
        .select("income_id, amount, goal_id, investment_id, budget_id")
        .in("income_id", incomeIds);

      (allocRows || []).forEach((row: any) => {
        const key = row.income_id;
        if (!key) return;
        allocationsByIncome[key] = allocationsByIncome[key] || { savings: 0, investments: 0, budgets: 0 };
        const amt = Number(row.amount) || 0;
        if (row.goal_id) allocationsByIncome[key].savings += amt;
        else if (row.investment_id) allocationsByIncome[key].investments += amt;
        else if (row.budget_id) allocationsByIncome[key].budgets += amt;
      });
    }

    const formatted: Transaction[] = sortedRows.map(row => {
      if (row.type === "income") income += row.amount;
      if (row.type === "expense") expenses += row.amount;

      const dateStr = row.transaction_date.split("T")[0];
      const alloc = allocationsByIncome[row.id] || { savings: 0, investments: 0, budgets: 0 };

      return {
        id: row.id,
        label: row.description || "Transaction",
        category: row.bgtr_categories?.name || "Uncategorized",
        amount: row.amount,
        type: row.type,
        date: dateStr,
        transaction_date: row.transaction_date,
        account_id: row.account_id,
        budget_id: row.budget_id ?? null,
        savings_allocated: alloc.savings,
        investment_allocated: alloc.investments,
        budget_allocated: alloc.budgets,
        color:
          row.type === "income"
            ? Colors.status.success
            : Colors.status.danger,
      };
    });

    setTransactions(formatted);
    setTotalIncome(income);
    setTotalExpenses(expenses);
    setIsLoading(false);
  }, [user, monthIndex, accountFilter]);

  useFocusEffect(
    useCallback(() => {
      fetchTransactions();
    }, [fetchTransactions]),
  );

  const totalPages = Math.max(1, Math.ceil(transactions.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const paginatedTransactions = transactions.slice(
    safePage * PAGE_SIZE,
    safePage * PAGE_SIZE + PAGE_SIZE,
  );
  const groupedTransactions = groupTransactionsByDate(paginatedTransactions);

  useEffect(() => {
    setPage(0);
  }, [monthIndex, accountFilter]);

  useEffect(() => {
    setPage((currentPage) => Math.min(currentPage, totalPages - 1));
  }, [totalPages]);

  const reportPeriod = useMemo(() => {
    const start = new Date(CURRENT_YEAR, monthIndex, 1);
    const end = new Date(CURRENT_YEAR, monthIndex + 1, 0);
    const formatPeriodDate = (date: Date) =>
      date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });

    return `${formatPeriodDate(start)} – ${formatPeriodDate(end)}`;
  }, [monthIndex]);

  const handleExportStatement = async () => {
    if (isExporting) return;

    if (transactions.length === 0) {
      showToast("warning", "There are no transactions to export.");
      return;
    }

    setIsExporting(true);

    try {
      const html = buildTransactionStatementHtml(transactions, {
        totalIncome,
        totalExpenses,
        netBalance: totalIncome - totalExpenses,
        transactionCount: transactions.length,
        reportPeriod,
        generatedAt: new Date(),
      });

      const { uri } = await Print.printToFileAsync({ html });

      if (Platform.OS === "web") {
        showToast("success", "Statement ready to save.");
        return;
      }

      const fileName = `Budgtr-Statement-${MONTHS[monthIndex].replace(
        /\s+/g,
        "-",
      )}.pdf`;

      let shareUri = uri;

      try {
        const source = new File(uri);
        const destination = new File(Paths.document, fileName);

        if (destination.exists) {
          destination.delete();
        }

        source.copy(destination);
        shareUri = destination.uri;
      } catch (copyError) {
        console.warn("Could not rename statement file:", copyError);
      }

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(shareUri, {
          mimeType: "application/pdf",
          UTI: "com.adobe.pdf",
          dialogTitle: "Save or share your Budgtr statement",
        });
      }

      showToast("success", "Statement generated successfully.");
    } catch (error) {
      console.error("Error generating statement:", error);
      showToast("error", "Failed to generate statement. Please try again.");
    } finally {
      setIsExporting(false);
    }
  };

  const filterAccountName = accounts.find(
    (account) => account.id === accountFilter,
  )?.name;

  const clearAccountFilter = () => {
    setAccountFilter(null);
    if (params.accountId) {
      router.setParams({ accountId: "" });
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Month selector */}
      <View style={styles.monthSelector}>
        <TouchableOpacity
          onPress={() => setMonthIndex(Math.max(0, monthIndex - 1))}
          style={styles.arrowBtn}
          disabled={monthIndex === 0}
        >
          <Ionicons
            name="chevron-back"
            size={22}
            color={monthIndex === 0 ? Colors.divider : Colors.primary}
          />
        </TouchableOpacity>
        <Heading size="md" weight="semibold">
          {currentMonth}
        </Heading>
        <TouchableOpacity
          onPress={() =>
            setMonthIndex(Math.min(MONTHS.length - 1, monthIndex + 1))
          }
          style={styles.arrowBtn}
          disabled={monthIndex === MONTHS.length - 1}
        >
          <Ionicons
            name="chevron-forward"
            size={22}
            color={
              monthIndex === MONTHS.length - 1 ? Colors.divider : Colors.primary
            }
          />
        </TouchableOpacity>
      </View>

      {/* Summary row */}
      <View style={styles.summaryContainer}>
        <View style={styles.summaryItem}>
          <View style={styles.summaryIcon}>
            <Ionicons
              name="arrow-down-circle"
              size={20}
              color={Colors.status.success}
            />
          </View>
          <View>
            <Label color={Colors.text.secondary} style={{textAlign: "center"}}>Income(mwk)</Label>
            <Body size="md" weight="semibold" color={Colors.status.success} style={{textAlign: "center", marginRight: 10}}>
             {totalIncome.toLocaleString()}
            </Body>
          </View>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <View style={styles.summaryIcon}>
            <Ionicons
              name="arrow-up-circle"
              size={20}
              color={Colors.status.danger}
            />
          </View>
          <View>
            <Label color={Colors.text.secondary} style={{textAlign:"center"}}>Expenses(mwk)</Label>
            <Body size="md" weight="semibold" color={Colors.status.danger} style={{textAlign: "center"}}>
              {totalExpenses.toLocaleString()}
            </Body>
          </View>
        </View>
      </View>

      {accountFilter && (
        <View style={styles.filterBar}>
          <Ionicons
            name="wallet-outline"
            size={16}
            color={Colors.primary}
          />
          <Body
            size="sm"
            weight="semibold"
            color={Colors.text.primary}
            style={{ flex: 1 }}
          >
            {filterAccountName || "Account"}
          </Body>
          <TouchableOpacity onPress={clearAccountFilter}>
            <Ionicons
              name="close-circle"
              size={18}
              color={Colors.text.secondary}
            />
          </TouchableOpacity>
        </View>
      )}

      {/* Transactions list */}
      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Label color={Colors.text.secondary}>Loading transactions...</Label>
        </View>
      ) : (
        <ScrollView
          style={styles.listContainer}
          showsVerticalScrollIndicator={false}
        >
          {groupedTransactions.map(([date, dayTransactions]) => (
            <View key={date}>
              <View style={styles.dateHeaderRow}>
                <Label color={Colors.text.secondary} weight="semibold">
                  {formatDateLabel(date)}
                </Label>
                <Label color={Colors.text.light}>
                  {new Date(date).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })}
                </Label>
              </View>
              <View style={styles.transactionGroup}>
                {dayTransactions.map((transaction) => (
                  <TransactionItem
                    key={transaction.id}
                    transaction={transaction}
                    onPress={() => setEditingTransaction(transaction)}
                  />
                ))}
              </View>
            </View>
          ))}
          {groupedTransactions.length === 0 && (
            <View style={{ padding: Spacing.xl, alignItems: "center" }}>
              <Label color={Colors.text.secondary}>
                No transactions for this month.
              </Label>
            </View>
          )}
          <View style={{ height: 80 }} />
        </ScrollView>
      )}

      {/* Pagination */}
      {!isLoading && transactions.length > 0 && (
        <View style={styles.paginationContainer}>
          <TouchableOpacity
            style={[
              styles.paginationButton,
              safePage === 0 && styles.paginationButtonDisabled,
            ]}
            onPress={() => setPage((currentPage) => Math.max(0, currentPage - 1))}
            disabled={safePage === 0}
          >
            <Ionicons
              name="chevron-back"
              size={16}
              color={Colors.primary}
            />
            <Label color={Colors.primary} weight="semibold">
              Prev
            </Label>
          </TouchableOpacity>

          <Label color={Colors.text.secondary}>
            Page {safePage + 1} of {totalPages}
          </Label>

          <TouchableOpacity
            style={[
              styles.paginationButton,
              safePage >= totalPages - 1 && styles.paginationButtonDisabled,
            ]}
            onPress={() =>
              setPage((currentPage) =>
                Math.min(totalPages - 1, currentPage + 1),
              )
            }
            disabled={safePage >= totalPages - 1}
          >
            <Label color={Colors.primary} weight="semibold">
              Next
            </Label>
            <Ionicons
              name="chevron-forward"
              size={16}
              color={Colors.primary}
            />
          </TouchableOpacity>
        </View>
      )}

      {/* FAB */}
      <TouchableOpacity
        style={[
          styles.fab,
          transactions.length > 0 && { bottom: Spacing["2xl"] + 52 },
        ]}
        onPress={() => setFabMenuVisible(true)}
      >
        <Ionicons name="add" size={28} color={Colors.background} />
      </TouchableOpacity>

      <Modal
        visible={fabMenuVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setFabMenuVisible(false)}
      >
        <Pressable
          style={styles.fabOverlay}
          onPress={() => setFabMenuVisible(false)}
        >
          <View style={styles.fabMenu}>
            <TouchableOpacity
              style={styles.fabMenuItem}
              onPress={() => router.push("/(tabs)/addIncome")}
            >
              <View
                style={[
                  styles.fabMenuIcon,
                  { backgroundColor: Colors.status.success + "15" },
                ]}
              >
                <Ionicons
                  name="add-circle"
                  size={20}
                  color={Colors.status.success}
                />
              </View>
              <Body size="md" weight="semibold" color={Colors.text.primary}>
                Add Income
              </Body>
            </TouchableOpacity>

            <View style={styles.fabMenuDivider} />

            <TouchableOpacity
              style={styles.fabMenuItem}
              onPress={() => router.push("/(tabs)/addExpense")}
            >
              <View
                style={[
                  styles.fabMenuIcon,
                  { backgroundColor: Colors.status.danger + "15" },
                ]}
              >
                <Ionicons
                  name="remove-circle"
                  size={20}
                  color={Colors.status.danger}
                />
              </View>
              <Body size="md" weight="semibold" color={Colors.text.primary}>
                Add Expense
              </Body>
            </TouchableOpacity>

            <View style={styles.fabMenuDivider} />

            <TouchableOpacity
              style={styles.fabMenuItem}
              onPress={() => {
                setFabMenuVisible(false);
                void handleExportStatement();
              }}
            >
              <View
                style={[
                  styles.fabMenuIcon,
                  { backgroundColor: Colors.primary + "15" },
                ]}
              >
                <Ionicons
                  name="download-outline"
                  size={20}
                  color={Colors.primary}
                />
              </View>
              <Body size="md" weight="semibold" color={Colors.text.primary}>
                Download Statement
              </Body>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Modal>

      <EditTransactionModal
        visible={editingTransaction !== null}
        transaction={editingTransaction}
        onClose={() => setEditingTransaction(null)}
        onSaved={() => {
          fetchTransactions();
        }}
      />

      {isExporting && (
        <View style={styles.loadingOverlay}>
          <View style={styles.loadingCard}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Body size="md" weight="semibold" color={Colors.text.primary}>
              Preparing your statement...
            </Body>
            <Label color={Colors.text.secondary}>
              Compiling all transactions for {currentMonth}
            </Label>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

