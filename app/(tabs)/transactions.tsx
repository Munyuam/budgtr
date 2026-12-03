import { Body, Heading, Label } from "@/components/Text";
import { TransactionItem } from "@/components/TransactionItem";
import { Colors, Spacing } from "@/constants/theme";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useState, useCallback } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/context/AuthContext";
import { Transaction } from "@/data/types";
import { styles } from "@/styles/transactions.styles";

const CURRENT_YEAR = new Date().getFullYear();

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
  const { user } = useAuth();

  const fetchTransactions = useCallback(async () => {
    if (!user) return;
    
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
        color:
          row.type === "income"
            ? Colors.status.success
            : Colors.status.danger,
      };
    });

    setTransactions(formatted);
    setTotalIncome(income);
    setTotalExpenses(expenses);
  }, [user, monthIndex]);

  useFocusEffect(
    useCallback(() => {
      fetchTransactions();
    }, [fetchTransactions]),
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
          </View>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

