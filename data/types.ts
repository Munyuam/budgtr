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
