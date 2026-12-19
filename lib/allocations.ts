import { supabase } from "@/lib/supabase";

export type AllocationTarget =
  | { kind: "budget"; budget_id: string }
  | { kind: "savings"; goal_id: string }
  | { kind: "investment"; investment_id: string };

export type IncomeAllocation = {
  id?: string;
  income_id: string;
  user_id: string | number;
  amount: number;
  budget_id?: string | null;
  goal_id?: string | null;
  investment_id?: string | null;
};

export async function fetchIncomeAllocations(incomeIds: string[]) {
  if (incomeIds.length === 0) return [] as any[];
  const { data, error } = await supabase
    .from("bgtr_income_allocations")
    .select("id, income_id, user_id, amount, budget_id, goal_id, investment_id")
    .in("income_id", incomeIds);
  if (error) {
    console.error("Error fetching allocations:", error);
    return [] as any[];
  }
  return data || [];
}

export function sumAllocations(rows: any[], incomeId?: string) {
  return (rows || [])
    .filter((r) => (incomeId ? r.income_id === incomeId : true))
    .reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
}

export async function getIncomeRemaining(incomeId: string): Promise<number | null> {
  const { data: income, error } = await supabase
    .from("bgtr_transactions")
    .select("id, amount")
    .eq("id", incomeId)
    .single();
  if (error || !income) return null;
  const allocs = await fetchIncomeAllocations([incomeId]);
  const allocated = sumAllocations(allocs, incomeId);
  return Math.max(0, (Number(income.amount) || 0) - allocated);
}

export async function insertAllocation(row: {
  user_id: string | number;
  income_id: string;
  amount: number;
  budget_id?: string | null;
  goal_id?: string | null;
  investment_id?: string | null;
}) {
  const { error } = await supabase.from("bgtr_income_allocations").insert({
    user_id: row.user_id,
    income_id: row.income_id,
    amount: row.amount,
    budget_id: row.budget_id ?? null,
    goal_id: row.goal_id ?? null,
    investment_id: row.investment_id ?? null,
  });
  return error;
}

export async function deleteBudgetAllocationsForIncome(incomeId: string) {
  const { error } = await supabase
    .from("bgtr_income_allocations")
    .delete()
    .eq("income_id", incomeId)
    .not("budget_id", "is", null);
  return error;
}

export async function deleteAllocationsForIncome(incomeId: string, userId: string | number) {
  const { error } = await supabase
    .from("bgtr_income_allocations")
    .delete()
    .eq("income_id", incomeId)
    .eq("user_id", userId);
  return error;
}

// Auto-fund budgets linked to an income type from matching incomes (oldest first).
export async function autoFundBudgetsForIncome(params: {
  userId: string | number;
  incomeId: string;
  incomeCategoryId: string | null;
  incomeAmount: number;
}) {
  const { userId, incomeId, incomeCategoryId, incomeAmount } = params;
  if (!incomeCategoryId) return;

  const { data: budgets } = await supabase
    .from("bgtr_budgets")
    .select("id, budgeted_amount, income_category_id, status")
    .eq("user_id", userId)
    .eq("income_category_id", incomeCategoryId)
    .neq("status", "inactive");

  const budgetRows = (budgets || []) as any[];
  if (budgetRows.length === 0) return;

  const budgetIds = budgetRows.map((b) => b.id);
  const { data: existingBudgetAllocs } = await supabase
    .from("bgtr_income_allocations")
    .select("budget_id, amount")
    .in("budget_id", budgetIds);

  const fundedByBudget: Record<string, number> = {};
  (existingBudgetAllocs || []).forEach((r: any) => {
    if (!r.budget_id) return;
    fundedByBudget[r.budget_id] = (fundedByBudget[r.budget_id] || 0) + (Number(r.amount) || 0);
  });

  // remaining on this income (including any allocations already inserted for it)
  const { data: incomeAllocs } = await supabase
    .from("bgtr_income_allocations")
    .select("amount")
    .eq("income_id", incomeId);
  const alreadyAllocated = (incomeAllocs || []).reduce((s: number, r: any) => s + (Number(r.amount) || 0), 0);
  let incomeRemaining = Math.max(0, incomeAmount - alreadyAllocated);

  for (const budget of budgetRows) {
    if (incomeRemaining <= 0) break;
    const budgeted = Number(budget.budgeted_amount) || 0;
    const funded = fundedByBudget[budget.id] || 0;
    const unfunded = Math.max(0, budgeted - funded);
    if (unfunded <= 0) continue;
    const toAllocate = Math.min(unfunded, incomeRemaining);
    if (toAllocate <= 0) continue;
    const error = await insertAllocation({
      user_id: userId,
      income_id: incomeId,
      budget_id: budget.id,
      amount: toAllocate,
    });
    if (!error) {
      fundedByBudget[budget.id] = funded + toAllocate;
      incomeRemaining -= toAllocate;
    }
  }
}

// When a budget is created/linked to an income type, fund it from existing incomes of that type.
export async function autoFundBudgetFromExistingIncomes(params: {
  userId: string | number;
  budgetId: string;
  incomeCategoryId: string | null;
  budgetedAmount: number;
}) {
  const { userId, budgetId, incomeCategoryId, budgetedAmount } = params;
  if (!incomeCategoryId) return;

  const { data: incomes } = await supabase
    .from("bgtr_transactions")
    .select("id, amount, transaction_date, created_at")
    .eq("user_id", userId)
    .eq("type", "income")
    .eq("category_id", incomeCategoryId)
    .order("transaction_date", { ascending: true })
    .order("created_at", { ascending: true });

  const incomeRows = (incomes || []) as any[];
  if (incomeRows.length === 0) return;

  const { data: existingBudgetAllocs } = await supabase
    .from("bgtr_income_allocations")
    .select("amount")
    .eq("budget_id", budgetId);
  let funded = (existingBudgetAllocs || []).reduce((s: number, r: any) => s + (Number(r.amount) || 0), 0);
  let unfunded = Math.max(0, budgetedAmount - funded);
  if (unfunded <= 0) return;

  const incomeIds = incomeRows.map((i) => i.id);
  const { data: allAllocs } = await supabase
    .from("bgtr_income_allocations")
    .select("income_id, amount")
    .in("income_id", incomeIds);
  const allocatedByIncome: Record<string, number> = {};
  (allAllocs || []).forEach((r: any) => {
    allocatedByIncome[r.income_id] = (allocatedByIncome[r.income_id] || 0) + (Number(r.amount) || 0);
  });

  for (const income of incomeRows) {
    if (unfunded <= 0) break;
    const remaining = Math.max(0, (Number(income.amount) || 0) - (allocatedByIncome[income.id] || 0));
    if (remaining <= 0) continue;
    const toAllocate = Math.min(unfunded, remaining);
    const error = await insertAllocation({
      user_id: userId,
      income_id: income.id,
      budget_id: budgetId,
      amount: toAllocate,
    });
    if (!error) {
      unfunded -= toAllocate;
      allocatedByIncome[income.id] = (allocatedByIncome[income.id] || 0) + toAllocate;
    }
  }
}
