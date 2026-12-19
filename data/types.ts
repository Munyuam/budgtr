export type Transaction = {
  id: string;
  label: string;
  category: string;
  amount: number;
  type: "income" | "expense";
  date: string;
  transaction_date: string;
  account_id?: string;
  budget_id?: string | null;
  icon?: string;
  color?: string;
  savings_allocated?: number;
  investment_allocated?: number;
  budget_allocated?: number;
};

export type Account = {
  id: string;
  user_id: number;
  name: string;
  is_default: boolean;
  is_archived: boolean;
  created_at: string;
};

export type AccountBalance = Account & {
  balance: number;
  transaction_count: number;
};

export type Budget = {
  id: string;
  category: string;
  budgeted: number;
  spent: number;
  icon?: string;
  color?: string;
  status?: "active" | "inactive";
};

export type SavingsGoal = {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline: string;
  icon?: string;
};
