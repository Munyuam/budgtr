import { Body, Heading, Label } from "@/components/Text";
import { TransactionItem } from "@/components/TransactionItem";
import { Colors, Shadows, Spacing } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useState, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { fetchAccounts, formatAccountName, pickDefaultAccount } from "@/lib/accounts";
import { Account } from "@/data/types";
import {
  ActivityIndicator,
  ImageBackground,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { styles } from "@/styles/home.styles";


// ==========================================================================
interface QuickActionProps {
  iconName: React.ComponentProps<typeof Ionicons>["name"];
  label: string;
  onPress: () => void;
  color?: string;
}

const QuickActionButton = ({
  iconName,
  label,
  onPress,
  color = Colors.primary,
}: QuickActionProps) => (
  <TouchableOpacity
    style={styles.quickAction}
    onPress={onPress}
    activeOpacity={0.7}
  >
    <View style={[styles.quickActionIcon, { backgroundColor: color + "15" }]}>
      <Ionicons name={iconName} size={26} color={color} />
    </View>
    <Label
      weight="light"
      color={Colors.text.secondary}
      style={styles.quickActionLabel}
    >
      {label}
    </Label>
  </TouchableOpacity>
);
// =========================================================================

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning,";
  if (hour < 17) return "Good afternoon,";
  return "Good evening,";
}

// Swap for a branded asset (e.g. require("@/assets/images/analysis-bg.png")) later.
const ANALYSIS_BG_URL = "https://picsum.photos/seed/budgtr-analysis/800/400";

export default function DashboardScreen() {
  const { user, signOut } = useAuth();
  const [menuVisible, setMenuVisible] = useState(false);
  const [userName] = useState("User");
  const [totalBalance, setTotalBalance] = useState(0);
  const [totalIncome, setTotalIncome] = useState(0);
  const [totalExpenses, setTotalExpenses] = useState(0);
  const [totalAllocations, setTotalAllocations] = useState(0);
  const [recentTransactions, setRecentTransactions] = useState<any[]>([]);
  const [dashboardAccount, setDashboardAccount] = useState<Account | null>(null);
  const [loading, setLoading] = useState(true);


// ==========================================================================
  const handleViewProfile = () => {
    setMenuVisible(false);
    router.push("/profile");
  };

  const handleViewAccounts = () => {
    setMenuVisible(false);
    router.push("/accounts");
  };

  const handleSignOut = async () => {
    setMenuVisible(false);
    await signOut();
  };
// =========================================================================

  const calculateTotalBalance = useCallback(async () => {
    // Fetch total income and expenses from the database

    if (!user) {
      setLoading(false);
      return;
    }

    setLoading(true);

    const accounts = await fetchAccounts(user.id);

    const { data: preference } = await supabase
      .from("bgtr_users")
      .select("dashboard_account_id")
      .eq("id", user.id)
      .single();

    const preferredAccount = preference?.dashboard_account_id
      ? accounts.find(
          (account) => account.id === preference.dashboard_account_id,
        ) ?? null
      : null;

    const selectedAccount = preferredAccount ?? pickDefaultAccount(accounts);
    setDashboardAccount(selectedAccount);

    const { data, error } = await supabase
      .from("bgtr_transactions")
      .select(
        "type, amount, id, transaction_date, created_at, description, account_id, bgtr_categories(name)",
      )
      .eq("user_id", user?.id)
      .order("transaction_date", { ascending: false })
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching transactions:", error);
      setLoading(false);
      return;
    }

    const sortedData = [...(data || [])].sort((a, b) => {
      const dateDiff =
        new Date(b.transaction_date).getTime() -
        new Date(a.transaction_date).getTime();

      if (dateDiff !== 0) return dateDiff;

      return (
        new Date(b.created_at ?? b.transaction_date).getTime() -
        new Date(a.created_at ?? a.transaction_date).getTime()
      );
    });

    const scopedData = selectedAccount
      ? sortedData.filter((t) => t.account_id === selectedAccount.id)
      : sortedData;

    const income = scopedData.filter((t) => t.type === "income");
    const expenses = scopedData.filter((t) => t.type === "expense");

    const totalIncome = income.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
    const totalExpenses = expenses.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

    const incomeIds = income.map((t: any) => t.id);
    let allocatedTotal = 0;
    if (incomeIds.length > 0) {
      const { data: allocRows } = await supabase
        .from("bgtr_income_allocations")
        .select("amount")
        .in("income_id", incomeIds);
      (allocRows || []).forEach((row: any) => { allocatedTotal += Number(row.amount) || 0; });
    }

    setTotalIncome(totalIncome);
    setTotalExpenses(totalExpenses);
    setTotalAllocations(allocatedTotal);
    setTotalBalance(totalIncome - allocatedTotal - totalExpenses);

    // update recent transactions (include allocation info for income remaining)
    const recentRows = sortedData.slice(0, 5);
    const recentIncomeIds = recentRows.filter((r: any) => r.type === "income").map((r: any) => r.id);
    const allocByIncome: Record<string, { savings: number; investments: number; budgets: number }> = {};
    if (recentIncomeIds.length > 0) {
      const { data: allocRows } = await supabase
        .from("bgtr_income_allocations")
        .select("income_id, amount, goal_id, investment_id, budget_id")
        .in("income_id", recentIncomeIds);
      (allocRows || []).forEach((row: any) => {
        if (!row.income_id) return;
        allocByIncome[row.income_id] = allocByIncome[row.income_id] || { savings: 0, investments: 0, budgets: 0 };
        const amt = Number(row.amount) || 0;
        if (row.goal_id) allocByIncome[row.income_id].savings += amt;
        else if (row.investment_id) allocByIncome[row.income_id].investments += amt;
        else if (row.budget_id) allocByIncome[row.income_id].budgets += amt;
      });
    }

    setRecentTransactions(
      recentRows.map((row: any) => {
        const alloc = allocByIncome[row.id] || { savings: 0, investments: 0, budgets: 0 };
        return {
          id: row.id,
          label: row.description || "Transaction",
          category: row.bgtr_categories?.name || "Uncategorized",
          amount: row.amount,
          type: row.type,
          date: row.transaction_date.split("T")[0],
          transaction_date: row.transaction_date,
          savings_allocated: alloc.savings,
          investment_allocated: alloc.investments,
          budget_allocated: alloc.budgets,
          color:
            row.type === "income"
              ? Colors.status.success
              : Colors.status.danger,
        };
      }),
    ); // Get the last 5 transactions

    setLoading(false);
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      calculateTotalBalance();
    }, [calculateTotalBalance]),
  );


  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.headerContainer}>
          <View>
            <Label weight="light" color={Colors.text.secondary}>
              {getGreeting()}
            </Label>
            <Heading size="lg" weight="semibold" style={{ textTransform: "capitalize" }}>
              {(user?.username || userName).split(" ")[0]} 👋
            </Heading>
          </View>
          <TouchableOpacity
            style={styles.avatarContainer}
            onPress={() => setMenuVisible(true)}
          >
            <Ionicons
              name="person-circle-outline"
              size={42}
              color={Colors.text.secondary}
            />
          </TouchableOpacity>
        </View>

        {/* Balance Card */}
        <View style={[styles.balanceCard, Shadows.md]}>
          <View style={styles.balanceCardTop}>
            <Label color={Colors.text.secondary}>Total Balance</Label>
            {dashboardAccount ? (
              <View style={styles.balanceAccountChip}>
                <Ionicons
                  name="wallet-outline"
                  size={12}
                  color={Colors.text.inverse}
                />
                <Label
                  color={Colors.text.inverse}
                  weight="semibold"
                  style={styles.balanceAccountName}
                  numberOfLines={1}
                >
                  {formatAccountName(dashboardAccount.name)}
                </Label>
              </View>
            ) : null}
          </View>
          {loading ? (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: Spacing.sm,
                marginVertical: Spacing.xs,
              }}
            >
              <ActivityIndicator size="small" color={Colors.primary} />
              <Label color={Colors.text.secondary}>Loading balance...</Label>
            </View>
          ) : (
            <Text style={styles.balanceAmount}>
              MWK {totalBalance.toLocaleString()}
            </Text>
          )}

          <View style={styles.dividerLine} />

          <View style={styles.incomeExpenseRow}>
            <View style={styles.incomeStat}>
              <View style={styles.statIconRow}>
                <View
                  style={[
                    styles.statDot,
                    { backgroundColor: Colors.status.success },
                  ]}
                />
                <Label color={Colors.text.secondary}>Income</Label>
              </View>
              {loading ? (
                <ActivityIndicator size="small" color={Colors.status.success} />
              ) : (
                <Body size="md" weight="semibold" color={Colors.status.success}>
                  +MWK {totalIncome.toLocaleString()}
                </Body>
              )}
            </View>
            <View style={styles.statDivider} />
            <View style={styles.allocationStat}>
              <View style={styles.statIconRow}>
                <View
                  style={[
                    styles.statDot,
                    { backgroundColor: Colors.status.warning },
                  ]}
                />
                <Label color={Colors.text.secondary}>Allocation</Label>
              </View>
              {loading ? (
                <ActivityIndicator size="small" color={Colors.status.warning} />
              ) : (
                <Body size="md" weight="semibold" color={Colors.status.warning}>
                    -MWK {totalAllocations.toLocaleString()}
                </Body>
              )}
            </View>
            <View style={styles.statDivider} />
            <View style={styles.expenseStat}>
              <View style={styles.statIconRow}>
                <View
                  style={[
                    styles.statDot,
                    { backgroundColor: Colors.status.danger },
                  ]}
                />
                <Label color={Colors.text.secondary}>Expenses</Label>
              </View>
              {loading ? (
                <ActivityIndicator size="small" color={Colors.status.danger} />
              ) : (
                <Body size="md" weight="semibold" color={Colors.status.danger}>
                  -MWK {totalExpenses.toLocaleString()}
                </Body>
              )}
            </View>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <View style={styles.quickActionsContainer}>
            <QuickActionButton
              iconName="add-circle"
              label="Add Income"
              onPress={() => router.push("/(tabs)/addIncome")}
              color={Colors.status.success}
            />
            <QuickActionButton
              iconName="remove-circle"
              label="Add Expense"
              onPress={() => router.push("/(tabs)/addExpense")}
              color={Colors.status.danger}
            />
            <QuickActionButton
              iconName="pie-chart"
              label="Budget"
              onPress={() => router.push("/(tabs)/budget")}
              color={Colors.primary}
            />
            <QuickActionButton
              iconName="trending-up"
              label="Savings"
              onPress={() => router.push("/(tabs)/savings")}
              color="#8B5CF6"
            />
          </View>
        </View>

        {/* Spending Analysis */}
        <View style={styles.section}>
          <TouchableOpacity
            onPress={() => router.push("/(tabs)/analysis")}
            activeOpacity={0.8}
            style={[styles.analysisCard, Shadows.md]}
          >
            <ImageBackground
              source={{ uri: ANALYSIS_BG_URL }}
              style={styles.analysisBackground}
              imageStyle={styles.analysisImageStyle}
            >
              <View style={styles.analysisOverlay}>
                <View style={styles.analysisIconWrap}>
                  <Ionicons name="pie-chart" size={26} color={Colors.text.inverse} />
                </View>
                <View style={styles.analysisTextWrap}>
                  <Body size="md" weight="semibold" color={Colors.text.inverse}>
                    Spending Analysis
                  </Body>
                  <Label color={Colors.text.inverse}>
                    See where your money goes in real time
                  </Label>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={20}
                  color={Colors.text.inverse}
                />
              </View>
            </ImageBackground>
          </TouchableOpacity>
        </View>

        {/* Recent Transactions */}
        <View style={styles.transactionsContainer}>
          <View style={styles.sectionHeader}>
            <Heading size="md" weight="semibold">
              Recent Transactions
            </Heading>
            <TouchableOpacity
              onPress={() => router.push("/(tabs)/transactions")}
            >
              <Label color={Colors.primary} weight="semibold">
                View All
              </Label>
            </TouchableOpacity>
          </View>

          <View style={styles.transactionsList}>
            {loading ? (
              <View
                style={{
                  padding: Spacing.lg,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: Spacing.sm,
                }}
              >
                <ActivityIndicator size="small" color={Colors.primary} />
                <Label color={Colors.text.secondary}>
                  Loading transactions...
                </Label>
              </View>
            ) : (
              <>
                {recentTransactions.map((transaction) => (
                  <TransactionItem
                    key={transaction.id}
                    transaction={transaction}
                  />
                ))}
                {recentTransactions.length === 0 && (
                  <View style={{ padding: Spacing.lg, alignItems: "center" }}>
                    <Label color={Colors.text.secondary}>
                      No recent transactions.
                    </Label>
                  </View>
                )}
              </>
            )}
          </View>
        </View>

        <View style={{ height: Spacing["3xl"] }} />
      </ScrollView>

      {/* Menu */}
      <Modal
        visible={menuVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuVisible(false)}
      >
        <Pressable
          style={styles.menuOverlay}
          onPress={() => setMenuVisible(false)}
        >
          <View style={styles.menuContainer}>
            <TouchableOpacity
              style={styles.menuItem}
              onPress={handleViewAccounts}
            >
              <Ionicons
                name="wallet-outline"
                size={20}
                color={Colors.text.primary}
              />
              <Body size="md" color={Colors.text.primary}>
                Accounts
              </Body>
            </TouchableOpacity>

            <View style={styles.menuDivider} />

            <TouchableOpacity
              style={styles.menuItem}
              onPress={handleViewProfile}
            >
              <Ionicons
                name="person-outline"
                size={20}
                color={Colors.text.primary}
              />
              <Body size="md" color={Colors.text.primary}>
                Profile
              </Body>
            </TouchableOpacity>

            <View style={styles.menuDivider} />

            <TouchableOpacity style={styles.menuItem} onPress={handleSignOut}>
              <Ionicons
                name="log-out-outline"
                size={20}
                color={Colors.status.danger}
              />
              <Body size="md" color={Colors.status.danger}>
                Sign out
              </Body>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

