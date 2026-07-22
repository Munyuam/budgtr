import { Body, Heading, Label } from "@/components/Text";
import { TransactionItem } from "@/components/TransactionItem";
import { BorderRadius, Colors, Shadows, Spacing } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState, useEffect } from "react";
import {supabase} from "@/lib/supabase";
import { ImageBackground,Modal,Pressable,ScrollView,StyleSheet,Text,TouchableOpacity,View,} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";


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
  const [recentTransactions, setRecentTransactions] = useState<any[]>([]);


// ==========================================================================
  const handleViewProfile = () => {
    setMenuVisible(false);
  };

  const handleSignOut = async () => {
    setMenuVisible(false);
    await signOut();
  };
// =========================================================================

  const calculateTotalBalance = async() => {
    // Fetch total income and expenses from the database

    if(!user) return;
  
    const { data, error } = await supabase
      .from("bgtr_transactions")
      .select("type, amount, id, transaction_date, description")
      .eq("user_id", user?.id);

    if (error) {
      console.error("Error fetching transactions:", error);
      return;
    }

    const income = data.filter((t) => t.type === "income");
    const expenses = data.filter((t) => t.type === "expense");

    console.log("Income transactions:", income);
    console.log("Expense transactions:", expenses);

    const totalIncome = income.reduce((sum, t) => sum + t.amount, 0);
    const totalExpenses = expenses.reduce((sum, t) => sum + t.amount, 0);

    console.log("Total Income:", totalIncome);
    console.log("Total Expenses:", totalExpenses);
    console.log("Total Balance:", totalIncome - totalExpenses);

    setTotalIncome(totalIncome);
    setTotalExpenses(totalExpenses);
    setTotalBalance(totalIncome - totalExpenses);

    // update recent transactions
    setRecentTransactions(data.slice(0,5)); // Get the last 5 transactions

  }

  useEffect(()=>{
      calculateTotalBalance(); 
  }, [user])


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
          </View>
          <Text style={styles.balanceAmount}>
            MWK {totalBalance.toLocaleString()}
          </Text>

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
              <Body size="md" weight="semibold" color={Colors.status.success}>
                +MWK {totalIncome.toLocaleString()}
              </Body>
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
              <Body size="md" weight="semibold" color={Colors.status.danger}>
                -MWK {totalExpenses.toLocaleString()}
              </Body>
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
                    See where your money goes this month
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
            {recentTransactions.map((transaction) => (
              <TransactionItem key={transaction.id} transaction={transaction} />
            ))}
            {recentTransactions.length === 0 && (
              <View style={{ padding: Spacing.lg, alignItems: "center" }}>
                <Label color={Colors.text.secondary}>
                  No recent transactions.
                </Label>
              </View>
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  headerContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.lg,
  },
  avatarContainer: {
    padding: 2,
  },
  balanceCard: {
    marginHorizontal: Spacing.lg,
    paddingVertical: Spacing["2xl"],
    paddingHorizontal: Spacing["2xl"],
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.xl,
    marginBottom: Spacing["2xl"],
  },
  balanceCardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  balanceBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.status.success + "20",
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: BorderRadius.full,
  },
  balanceAmount: {
    fontFamily: "Inter_700Bold",
    fontSize: 34,
    color: Colors.text.inverse,
    letterSpacing: -0.5,
    marginBottom: Spacing.xl,
  },
  dividerLine: {
    height: 1,
    backgroundColor: "rgba(255,255,255,0.12)",
    marginBottom: Spacing.xl,
  },
  incomeExpenseRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  incomeStat: {
    flex: 1,
  },
  expenseStat: {
    flex: 1,
    alignItems: "flex-end",
  },
  statIconRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginBottom: 4,
  },
  statDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statDivider: {
    width: 1,
    height: 44,
    backgroundColor: "rgba(255,255,255,0.15)",
  },
  section: {
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing["2xl"],
  },
  quickActionsContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: Spacing.sm,
  },
  quickAction: {
    flex: 1,
    alignItems: "center",
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.sm,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.sm,
  },
  quickActionIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  quickActionLabel: {
    fontSize: 11,
    textAlign: "center",
  },
  analysisCard: {
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: "hidden",
  },
  analysisBackground: {
    width: "100%",
  },
  analysisImageStyle: {
    borderRadius: BorderRadius.sm,
  },
  analysisOverlay: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.lg,
    backgroundColor: "rgba(0,0,0,0.45)",
  },
  analysisIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: "rgba(255,255,255,0.15)",
    justifyContent: "center",
    alignItems: "center",
  },
  analysisTextWrap: {
    flex: 1,
    gap: 2,
  },
  transactionsContainer: {
    paddingHorizontal: Spacing.lg,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  transactionsList: {
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.divider,
    overflow: "hidden",
    backgroundColor: Colors.background,
  },
  menuOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
  },
  menuContainer: {
    position: "absolute",
    top: 60,
    right: Spacing.lg,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.sm,
    minWidth: 180,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.md,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
  menuDivider: {
    height: 1,
    backgroundColor: Colors.divider,
    marginHorizontal: Spacing.sm,
  },
});