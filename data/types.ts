export type Transaction = {
  id: string;
  label: string;
  category: string;
  amount: number;
  type: "income" | "expense";
  date: string;
  transaction_date: string;
  icon?: string;
  color?: string;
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
