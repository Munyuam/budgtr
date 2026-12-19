import { Body, Heading, Label } from "@/components/Text";
import { BottomSheet } from "@/components/BottomSheet";
import { Colors, Shadows, Spacing } from "@/constants/theme";
import DateTimePicker, { DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "@/lib/supabase";
import { useState, useEffect, useCallback } from "react";
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { styles } from "@/styles/savings.styles";


// =================================DEFINING OBJECTS=============================
// ==============================================================================
type IoniconsName = React.ComponentProps<typeof Ionicons>["name"];
type SavingsGoal = {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  target_date: string;
  icon: string;
};

type Investment = {
  id: string;
  name: string;
  amount: number;
  type: string;
  date: string;
};

const mapRowToGoal = (row: any): SavingsGoal => ({
  id: row.id,
  name: row.name,
  targetAmount: row.target_amount,
  currentAmount: row.current_amount,
  target_date: row.target_date,
  icon: row.icon,
});

const GOAL_ICONS: Record<string, IoniconsName> = {
  "Emergency Fund": "shield-checkmark-outline",
  Vacation: "airplane-outline",
  "New Laptop": "laptop-outline",
  "Car Down Payment": "car-outline",
};

const INVESTMENT_TYPE_COLORS: Record<string, string> = {
  Stock: Colors.primary,
  Shares: Colors.primary,
  Bond: Colors.status.warning,
  Crypto: Colors.accent,
  "Bank Savings": Colors.primary,
  Group: Colors.primary,
  "Land/Property": Colors.status.warning,
  Managed: Colors.primary,
  Digital: Colors.accent,
  Retirement: Colors.primary,
  Business: Colors.accent,
  Other: Colors.text.secondary,
};

const INVESTMENT_TYPE_ICONS: Record<string, IoniconsName> = {
  Stock: "trending-up",
  Bond: "ribbon-outline",
  Crypto: "logo-bitcoin",
  Other: "briefcase-outline",
};

interface SavingsGoalCardProps {
  goal: SavingsGoal;
  onPress?: () => void;
}
// ==================================SAVINGS GOAL CARD COMPONENT========================

const SavingsGoalCard = ({ goal, onPress }: SavingsGoalCardProps) => {
  const percentage =
    goal.targetAmount > 0
      ? Math.min((goal.currentAmount / goal.targetAmount) * 100, 100)
      : 0;
  const iconName = (GOAL_ICONS[goal.name] || goal.icon || "star-outline") as IoniconsName;

  return (
    <TouchableOpacity style={styles.goalCard} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.goalHeader}>
        <View style={styles.goalTitleRow}>
          <View style={styles.goalIconBg}>
            <Ionicons name={iconName} size={22} color={Colors.accent} />
          </View>
          <View style={styles.goalTitleText}>
            <Body size="md" weight="semibold">
              {goal.name}
            </Body>
            <Label color={Colors.text.secondary}>Due {goal.target_date}</Label>
          </View>
        </View>
        <View style={styles.percentageCircle}>
          <Body size="sm" weight="semibold" color={Colors.primary}>
            {percentage.toFixed(0)}%
          </Body>
        </View>
      </View>

      {/* Progress bar */}
      <View style={styles.goalProgressTrack}>
        <View
          style={[styles.goalProgressFill, { width: `${percentage}%` as any }]}
        />
      </View>

      {/* Amounts */}
      <View style={styles.goalAmountRow}>
        <View>
          <Label color={Colors.text.secondary}>Saved</Label>
          <Body size="md" weight="semibold" color={Colors.primary}>
            MWK {goal.currentAmount.toLocaleString()}
          </Body>
        </View>
        <View style={styles.goalAmountRight}>
          <Label color={Colors.text.secondary}>Target</Label>
          <Body size="md" weight="semibold">
            MWK {goal.targetAmount.toLocaleString()}
          </Body>
        </View>
      </View>
    </TouchableOpacity>
  );
};

// ====================================SAVINGS SCREEN COMPONENT========================
export default function SavingsScreen() {
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>([]);
  const [investments, setInvestments] = useState<Investment[]>([]);
  const [isLoading, setIsLoading] = useState(true);


  const [addGoalVisible, setAddGoalVisible] = useState(false);
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [goalName, setGoalName] = useState("");
  const [goalTarget, setGoalTarget] = useState("");
  const [goalCurrent, setGoalCurrent] = useState("");
  const [goalTargetDate, setGoalTargetDate] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [goalError, setGoalError] = useState("");

  const [addInvVisible, setAddInvVisible] = useState(false);
  const [editingInvId, setEditingInvId] = useState<string | null>(null);
  const [invName, setInvName] = useState("");
  const [invType, setInvType] = useState("Stock");
  const [invAmount, setInvAmount] = useState("");
  const [invDate, setInvDate] = useState<Date | null>(null);
  const [showInvDatePicker, setShowInvDatePicker] = useState(false);
  const [invError, setInvError] = useState("");

  const { user } = useAuth();


  const totalSaved = savingsGoals.reduce((s, g) => s + g.currentAmount, 0);
  const totalInvested = investments.reduce((s, i) => s + i.amount, 0);

  const INVESTMENT_TYPES = [
        "Stock",
        "Shares",
        "Loans to Government/Company",
        "Short-term Government Loan",
        "Bank Savings",
        "Group Investment",
        "Safe Short-term Savings",
        "Land/Property",
        "Managed Investment",
        "Digital Money",
        "Retirement Savings",
        "Commodities ",
        "Business",
        "Other",
      ];

  const fetchSavingsGoals = useCallback(async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from("bgtr_savings_goals")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching savings goals from Supabase:", error);
      return;
    }

    setSavingsGoals((data || []).map(mapRowToGoal));
  }, [user]);

  const fetchInvestments = useCallback(async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from("bgtr_investments")
      .select("*")
      .eq("user_id", user.id)
      .order("date", { ascending: false });

    if (error) {
      console.error("Error fetching investments:", error);
      return;
    }
    setInvestments(data || []);
  }, [user]);

  useEffect(() => {
    let cancelled = false;

    const loadSavingsData = async () => {
      if (!user) {
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      await Promise.all([fetchSavingsGoals(), fetchInvestments()]);

      if (!cancelled) {
        setIsLoading(false);
      }
    };

    loadSavingsData();

    return () => {
      cancelled = true;
    };
  }, [user, fetchSavingsGoals, fetchInvestments]);


  const resetGoalForm = () => {
    setGoalName("");
    setGoalTarget("");
    setGoalCurrent("");
    setGoalTargetDate(null);
    setGoalError("");
  };

  const handleDateChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
  // Android closes the picker automatically after a selection; iOS keeps it inline
  if (Platform.OS === "android") {
    setShowDatePicker(false);
  }
  if (event.type === "set" && selectedDate) {
    setGoalTargetDate(selectedDate);
  }
};

  const formatDate = (date: Date) =>
    date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
  });

  const handleCloseModal = () => {
    setAddGoalVisible(false);
    setEditingGoalId(null);
    resetGoalForm();
  };

  const handleEditGoal = (goal: SavingsGoal) => {
    setEditingGoalId(goal.id);
    setGoalName(goal.name);
    setGoalTarget(goal.targetAmount.toString());
    setGoalCurrent(goal.currentAmount.toString());
    setGoalTargetDate(new Date(goal.target_date));
    setAddGoalVisible(true);
  };

  const handleAddGoal = async () => {
    if (!goalName.trim()) {
      setGoalError("Please enter a goal name.");
      return;
    }

    const targetValue = parseFloat(goalTarget);
    if (!goalTarget.trim() || isNaN(targetValue) || targetValue <= 0) {
      setGoalError("Please enter a valid target amount.");
      return;
    }

    const currentValue = goalCurrent.trim() ? parseFloat(goalCurrent) : 0;
    if (isNaN(currentValue) || currentValue < 0) {
      setGoalError("Please enter a valid current amount.");
      return;
    }

    if (!goalTargetDate) {
      setGoalError("Please select a target date.");
      return;
    }

    if (!user) {
      setGoalError("You must be logged in to add a goal.");
      return;
    }

    if (editingGoalId) {
      const { error } = await supabase
        .from("bgtr_savings_goals")
        .update({
          name: goalName.trim(),
          target_amount: targetValue,
          current_amount: currentValue,
          target_date: goalTargetDate.toISOString().split("T")[0],
        })
        .eq("id", editingGoalId)
        .eq("user_id", user.id);

      if (error) {
        console.error("Error updating savings goal in Supabase:", error);
        setGoalError("Failed to update savings goal. Please try again.");
        return;
      }
    } else {
      const { error } = await supabase.from("bgtr_savings_goals").insert({
        user_id: user.id,
        name: goalName.trim(),
        target_amount: targetValue,
        current_amount: currentValue,
        target_date: goalTargetDate.toISOString().split("T")[0],
      });

      if (error) {
        console.error("Error adding savings goal to Supabase:", error);
        setGoalError("Failed to add savings goal. Please try again.");
        return;
      }
    }

    await fetchSavingsGoals();
    handleCloseModal();
  };

  const handleInvDateChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    if (Platform.OS === "android") {
      setShowInvDatePicker(false);
    }
    if (event.type === "set" && selectedDate) {
      setInvDate(selectedDate);
    }
  };

  const resetInvestmentForm = () => {
    setEditingInvId(null);
    setInvName("");
    setInvType("Stock");
    setInvAmount("");
    setInvDate(null);
    setShowInvDatePicker(false);
    setInvError("");
  };

  const handleCloseInvestmentModal = () => {
    setAddInvVisible(false);
    resetInvestmentForm();
  };

  const handleEditInvestment = (investment: Investment) => {
    const parsedDate = new Date(investment.date);
    setEditingInvId(investment.id);
    setInvName(investment.name);
    setInvType(
      INVESTMENT_TYPES.includes(investment.type) ? investment.type : "Other",
    );
    setInvAmount(String(investment.amount));
    setInvDate(
      Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate,
    );
    setInvError("");
    setAddInvVisible(true);
  };

  const handleAddInvestment = async () => {
    if (!invName.trim()) {
      setInvError("Name required");
      return;
    }
    const amountValue = parseFloat(invAmount);
    if (!invAmount.trim() || isNaN(amountValue) || amountValue <= 0) {
      setInvError("Enter a valid amount");
      return;
    }
    if (!invDate) {
      setInvError("Select a date");
      return;
    }
    if (!user) {
      setInvError("Log in first");
      return;
    }

    const payload = {
      name: invName.trim(),
      type: invType,
      amount: amountValue,
      date: invDate.toISOString().split("T")[0],
    };

    const result = editingInvId
      ? await supabase
          .from("bgtr_investments")
          .update(payload)
          .eq("id", editingInvId)
          .eq("user_id", user.id)
      : await supabase.from("bgtr_investments").insert({
          user_id: user.id,
          ...payload,
        });

    if (result.error) {
      console.error("Error saving investment:", result.error);
      setInvError("Could not save");
      return;
    }

    await fetchInvestments();
    handleCloseInvestmentModal();
  };



  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.headerContainer}>
          <Heading size="lg" weight="semibold">
            Savings & Investments
          </Heading>
        </View>

        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Label color={Colors.text.secondary}>Loading...</Label>
          </View>
        ) : (
          <>
            {/* Overview */}
            <View style={[styles.overviewCard, Shadows.md]}>
          <View style={styles.overviewRow}>
            <View style={styles.overviewItem}>
              <View style={styles.overviewIcon}>
                <Ionicons name="wallet" size={18} color={Colors.primary} />
              </View>
              <Label color={Colors.text.secondary}>Total Saved</Label>
              <Body size="lg" weight="semibold" color={Colors.primary}>
                MWK {totalSaved.toLocaleString()}
              </Body>
            </View>
            <View style={styles.overviewDivider} />
            <View style={styles.overviewItem}>
              <View
                style={[
                  styles.overviewIcon,
                  { backgroundColor: Colors.accent + "15" },
                ]}
              >
                <Ionicons name="trending-up" size={18} color={Colors.accent} />
              </View>
              <Label color={Colors.text.secondary}>Invested</Label>
              <Body size="lg" weight="semibold" color={Colors.accent}>
                MWK {totalInvested.toLocaleString()}
              </Body>
            </View>
          </View>
        </View>

        {/* Savings Goals */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Heading size="md" weight="semibold">
              Savings Goals
            </Heading>
            <TouchableOpacity
              style={styles.addGoalBtn}
              onPress={() => setAddGoalVisible(true)}
            >
              <Ionicons
                name="add-circle-outline"
                size={18}
                color={Colors.accent}
              />
              <Label color={Colors.accent} weight="semibold">
                {" "}
                Add Goal
              </Label>
            </TouchableOpacity>
          </View>

          {savingsGoals.map((goal) => (
            <SavingsGoalCard key={goal.id} goal={goal} onPress={() => handleEditGoal(goal)} />
          ))}
          {savingsGoals.length === 0 && (
            <View style={{ padding: Spacing.lg, alignItems: "center" }}>
              <Label color={Colors.text.secondary}>
                No goals yet.
              </Label>
            </View>
          )}
        </View>

        {/* Investments */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Heading size="md" weight="semibold">
              Investments
            </Heading>
            <TouchableOpacity
              style={styles.addGoalBtn}
              onPress={() => setAddInvVisible(true)}
            >
              <Ionicons
                name="add-circle-outline"
                size={18}
                color={Colors.accent}
              />
              <Label color={Colors.accent} weight="semibold">
                {" "}
                Add
              </Label>
            </TouchableOpacity>
          </View>

          <View style={styles.investmentsList}>
            {investments.map((investment, index) => {
              const typeColor =
                INVESTMENT_TYPE_COLORS[investment.type] ||
                Colors.text.secondary;
              const typeIcon =
                INVESTMENT_TYPE_ICONS[investment.type] || "briefcase-outline";
              const isLast = index === investments.length - 1;

              return (
                <TouchableOpacity
                  key={investment.id}
                  style={[
                    styles.investmentItem,
                    !isLast && styles.investmentItemBorder,
                  ]}
                  onPress={() => handleEditInvestment(investment)}
                  activeOpacity={0.7}
                >
                  <View
                    style={[
                      styles.investmentIcon,
                      { backgroundColor: typeColor + "15" },
                    ]}
                  >
                    <Ionicons name={typeIcon} size={20} color={typeColor} />
                  </View>
                  <View style={styles.investmentContent}>
                    <Body size="md" weight="semibold" numberOfLines={1}>
                      {investment.name}
                    </Body>
                    <Label color={Colors.text.secondary} numberOfLines={1}>
                      {investment.type} · {investment.date}
                    </Label>
                  </View>
                  <View style={styles.investmentRight}>
                    <Body size="md" weight="semibold" numberOfLines={1}>
                      MWK {investment.amount.toLocaleString()}
                    </Body>
                    <Ionicons
                      name="create-outline"
                      size={14}
                      color={Colors.text.light}
                    />
                  </View>
                </TouchableOpacity>
              );
            })}
            {investments.length === 0 && (
              <View style={{ padding: Spacing.lg, alignItems: "center" }}>
                <Label color={Colors.text.secondary}>
                  No investments yet.
                </Label>
              </View>
            )}
          </View>
        </View>
          </>
        )}

        <View style={{ height: Spacing["3xl"] }} />
      </ScrollView>

      {/* Add Goal Modal */}
      <BottomSheet
        visible={addGoalVisible}
        onClose={handleCloseModal}
        animationType="slide"
        overlayStyle={styles.modalOverlay}
        sheetStyle={styles.modalCard}
      >
              <View style={styles.modalHeader}>
                <Heading size="md" weight="semibold">
                  {editingGoalId ? "Edit Savings Goal" : "New Savings Goal"}
                </Heading>
                <TouchableOpacity onPress={handleCloseModal}>
                  <Ionicons name="close" size={24} color={Colors.text.primary} />
                </TouchableOpacity>
              </View>

              <Label weight="semibold" color={Colors.text.primary} style={styles.modalFieldLabel}>
                Goal name
              </Label>
              <TextInput
                style={styles.modalInput}
                placeholder="e.g. Emergency Fund"
                placeholderTextColor={Colors.text.light}
                value={goalName}
                onChangeText={setGoalName}
              />

              <Label weight="semibold" color={Colors.text.primary} style={styles.modalFieldLabel}>
                Target amount (MWK)
              </Label>
              <TextInput
                style={styles.modalInput}
                placeholder="0.00"
                placeholderTextColor={Colors.text.light}
                keyboardType="decimal-pad"
                value={goalTarget}
                onChangeText={setGoalTarget}
              />

              <Label weight="semibold" color={Colors.text.primary} style={styles.modalFieldLabel}>
                Current saved amount (MWK)
              </Label>
              <TextInput
                style={styles.modalInput}
                placeholder="0.00"
                placeholderTextColor={Colors.text.light}
                keyboardType="decimal-pad"
                value={goalCurrent}
                onChangeText={setGoalCurrent}
              />

              <Label weight="semibold" color={Colors.text.primary} style={styles.modalFieldLabel}>
                Target Date
              </Label>
              <TouchableOpacity
                style={styles.modalInput}
                onPress={() => setShowDatePicker(true)}
              >
                <Body size="md" color={goalTargetDate ? Colors.text.primary : Colors.text.light}>
                  {goalTargetDate ? formatDate(goalTargetDate) : "Select a date"}
                </Body>
              </TouchableOpacity>

              {showDatePicker && (
                <DateTimePicker
                  value={goalTargetDate || new Date()}
                  mode="date"
                  display={Platform.OS === "ios" ? "spinner" : "default"}
                  minimumDate={new Date()} // prevents picking a target date in the past
                  onChange={handleDateChange}
                />
              )}
              {goalError ? (
                <View style={styles.goalErrorRow}>
                  <Ionicons
                    name="alert-circle-outline"
                    size={14}
                    color={Colors.status.danger}
                  />
                  <Body size="sm" color={Colors.status.danger}>
                    {goalError}
                  </Body>
                </View>
              ) : null}

              <TouchableOpacity style={styles.modalSaveBtn} onPress={handleAddGoal}>
                <Body size="md" weight="semibold" color={Colors.text.inverse}>
                  Save Goal
                </Body>
              </TouchableOpacity>
      </BottomSheet>

      {/* Add Investment Modal */}
      <BottomSheet
        visible={addInvVisible}
        onClose={handleCloseInvestmentModal}
        animationType="slide"
        overlayStyle={styles.modalOverlay}
        sheetStyle={styles.modalCard}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.modalScrollContent}
        >
          <View style={styles.modalHeader}>
            <Heading size="md" weight="semibold">
              {editingInvId ? "Edit Investment" : "New Investment"}
            </Heading>
            <TouchableOpacity onPress={handleCloseInvestmentModal}>
              <Ionicons name="close" size={22} color={Colors.text.primary} />
            </TouchableOpacity>
          </View>

          <Label weight="semibold" color={Colors.text.primary} style={styles.modalFieldLabel}>
            Name
          </Label>
          <TextInput
            style={styles.modalInput}
            placeholder="e.g. Apple Stock"
            placeholderTextColor={Colors.text.light}
            value={invName}
            onChangeText={setInvName}
          />

          <Label weight="semibold" color={Colors.text.primary} style={styles.modalFieldLabel}>
            Amount
          </Label>
          <TextInput
            style={styles.modalInput}
            placeholder="0.00"
            placeholderTextColor={Colors.text.light}
            keyboardType="decimal-pad"
            value={invAmount}
            onChangeText={setInvAmount}
          />

          <Label weight="semibold" color={Colors.text.primary} style={styles.modalFieldLabel}>
            Type
          </Label>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.typeRow}
            contentContainerStyle={styles.typeRowContent}
          >
            {INVESTMENT_TYPES.map((type) => (
              <TouchableOpacity
                key={type}
                style={[styles.typeBtn, invType === type && styles.typeBtnActive]}
                onPress={() => setInvType(type)}
              >
                <Body
                  size="sm"
                  weight="semibold"
                  color={invType === type ? Colors.text.inverse : Colors.text.primary}
                  numberOfLines={1}
                >
                  {type}
                </Body>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Label weight="semibold" color={Colors.text.primary} style={styles.modalFieldLabel}>
            Date
          </Label>
          <TouchableOpacity
            style={styles.modalInput}
            onPress={() => setShowInvDatePicker(true)}
          >
            <Body size="md" color={invDate ? Colors.text.primary : Colors.text.light}>
              {invDate ? formatDate(invDate) : "Select a date"}
            </Body>
          </TouchableOpacity>

          {showInvDatePicker && (
            <DateTimePicker
              value={invDate || new Date()}
              mode="date"
              display={Platform.OS === "ios" ? "spinner" : "default"}
              onChange={handleInvDateChange}
            />
          )}
          {invError ? (
            <View style={styles.goalErrorRow}>
              <Ionicons
                name="alert-circle-outline"
                size={14}
                color={Colors.status.danger}
              />
              <Body size="sm" color={Colors.status.danger}>
                {invError}
              </Body>
            </View>
          ) : null}

          <TouchableOpacity style={styles.modalSaveBtn} onPress={handleAddInvestment}>
            <Body size="md" weight="semibold" color={Colors.text.inverse}>
              Save
            </Body>
          </TouchableOpacity>
        </ScrollView>
      </BottomSheet>
    </SafeAreaView>
  );
}

