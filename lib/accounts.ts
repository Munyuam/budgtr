import { Account, AccountBalance } from "@/data/types";
import { supabase } from "@/lib/supabase";

export const DEFAULT_ACCOUNT_NAME = "Main Account";

export function formatAccountName(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

interface FetchAccountOptions {
  includeArchived?: boolean;
}

export async function fetchAccounts(
  userId: number,
  { includeArchived = false }: FetchAccountOptions = {},
): Promise<Account[]> {
  let query = supabase
    .from("bgtr_accounts")
    .select("id, user_id, name, is_default, is_archived, created_at")
    .eq("user_id", userId)
    .order("is_default", { ascending: false })
    .order("created_at", { ascending: true });

  if (!includeArchived) {
    query = query.eq("is_archived", false);
  }

  const { data, error } = await query;

  if (error) {
    console.error("Error fetching accounts:", error);
    return [];
  }

  return (data || []) as Account[];
}

export async function fetchAccountBalances(
  userId: number,
  { includeArchived = false }: FetchAccountOptions = {},
): Promise<AccountBalance[]> {
  let query = supabase
    .from("bgtr_account_balances")
    .select("*")
    .eq("user_id", userId)
    .order("is_archived", { ascending: true })
    .order("is_default", { ascending: false })
    .order("created_at", { ascending: true });

  if (!includeArchived) {
    query = query.eq("is_archived", false);
  }

  const { data, error } = await query;

  if (error) {
    console.error("Error fetching account balances:", error);
    return [];
  }

  return (data || []).map((row: any) => ({
    ...row,
    balance: Number(row.balance) || 0,
    transaction_count: Number(row.transaction_count) || 0,
  })) as AccountBalance[];
}

export function pickDefaultAccount(accounts: Account[]): Account | null {
  return accounts.find((account) => account.is_default) ?? accounts[0] ?? null;
}
