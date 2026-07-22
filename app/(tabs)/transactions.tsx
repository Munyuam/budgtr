import { Body, Heading, Label } from "@/components/Text";
import { TransactionItem } from "@/components/TransactionItem";
import { BorderRadius, Colors, Spacing } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useState, useEffect, useCallback } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/context/AuthContext";
import { Transaction } from "@/data/types";

const MONTHS = [
  "Jan 2026",
  "Feb 2026",
  "Mar 2026",
  "Apr 2026",
  "May 2026",
  "June 2026",
  "July 2026",
  "Aug 2026",
];

const groupTransactionsByDate = (transactions: Transaction[]) => {
  const grouped: { [key: string]: Transaction[] } = {};
  transactions.forEach((transaction) => {
    if (!grouped[transaction.date]) {
      grouped[transaction.date] = [];
    }
    grouped[transaction.date].push(transaction);
  });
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
  const [monthIndex, setMonthIndex] = useState(6); // July 2026 (current month)
  const currentMonth = MONTHS[monthIndex];
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [totalIncome, setTotalIncome] = useState(0);
  const [totalExpenses, setTotalExpenses] = useState(0);
  const [fabMenuVisible, setFabMenuVisible] = useState(false);
  const { user } = useAuth();

  const fetchTransactions = async () => {
    if (!user) return;
    
    // Month starts at 0 for Jan, monthIndex is 0 for Jan.
    const startDate = new Date(2026, monthIndex, 1).toISOString();
    const endDate = new Date(2026, monthIndex + 1, 0, 23, 59, 59).toISOString();

    const { data, error } = await supabase
      .from("bgtr_transactions")
      .select(`
        *,
        bgtr_categories(name)
      `)
      .eq("user_id", user.id)
      .gte("transaction_date", startDate)
      .lte("transaction_date", endDate)
      .order("transaction_date", { ascending: false });

    if (error) {
      console.error("Error fetching transactions:", error);
      return;
    }

    let income = 0;
    let expenses = 0;

    const formatted: Transaction[] = (data || []).map(row => {
      if (row.type === "income") income += row.amount;
      if (row.type === "expense") expenses += row.amount;

      const dateStr = row.transaction_date.split("T")[0];

      return {
        id: row.id,
        label: row.description || "Transaction",
        category: row.bgtr_categories?.name || "Uncategorized",
        amount: row.amount,
        type: row.type,
        date: dateStr,
        transaction_date: row.transaction_date,
      };
    });

    setTransactions(formatted);
    setTotalIncome(income);
    setTotalExpenses(expenses);
  };

  useFocusEffect(
    useCallback(() => {
      fetchTransactions();
    }, [user, monthIndex])
  );

  const groupedTransactions = groupTransactionsByDate(transactions);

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

      {/* Transactions list */}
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

      {/* FAB */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => setFabMenuVisible(true)}
      >
        <Ionicons name="add" size={28} color={Colors.accent} />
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
              onPress={() => router.push("/(tabs)/")}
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
          </View>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  monthSelector: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.lg,
  },
  arrowBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.surface,
    justifyContent: "center",
    alignItems: "center",
  },
  summaryContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.lg,
    backgroundColor: Colors.surface,
    marginHorizontal: Spacing.lg,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  summaryItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  summaryIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.background,
    justifyContent: "center",
    alignItems: "center",
  },
  summaryDivider: {
    width: 1,
    height: 40,
    backgroundColor: Colors.divider,
    marginHorizontal: 8,
  },

  listContainer: {
    flex: 1,
    paddingTop: Spacing.md,
  },
  dateHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    marginTop: Spacing.md,
  },
  transactionGroup: {
    marginHorizontal: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.divider,
    overflow: "hidden",
    backgroundColor: Colors.background,
  },
  fab: {
    position: "absolute",
    bottom: Spacing["2xl"],
    right: Spacing.lg,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.accent,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
  },
  fabOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.15)",
    justifyContent: "flex-end",
    alignItems: "flex-end",
  },
  fabMenu: {
    marginBottom: 96, // sits just above the FAB
    marginRight: Spacing.lg,
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    minWidth: 200,
    paddingVertical: Spacing.sm,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  fabMenuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
  fabMenuIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
  },
  fabMenuDivider: {
    height: 1,
    backgroundColor: Colors.divider,
    marginHorizontal: Spacing.sm,
  },
});
