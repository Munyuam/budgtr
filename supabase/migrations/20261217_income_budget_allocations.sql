-- Budgtr: link income to budgets/accounts/savings/investments
-- Review before running. All changes are additive / nullable for existing data.

begin;

-- 1) Link transactions (income) to budgets
alter table public.bgtr_transactions
  add column if not exists budget_id uuid null references public.bgtr_budgets(id) on delete set null;

create index if not exists idx_bgtr_transactions_budget_id
  on public.bgtr_transactions (budget_id);

-- 2) Budgets: optional account + income category link
alter table public.bgtr_budgets
  add column if not exists account_id uuid null references public.bgtr_accounts(id) on delete set null;

alter table public.bgtr_budgets
  add column if not exists income_category_id uuid null references public.bgtr_categories(id) on delete set null;

create index if not exists idx_bgtr_budgets_account_id
  on public.bgtr_budgets (account_id);

create index if not exists idx_bgtr_budgets_income_category_id
  on public.bgtr_budgets (income_category_id);

-- 3) Savings contributions: link to income (reuses existing table)
-- Table bgtr_savings_contributions is expected to exist (see RLS). Add columns defensively.
alter table public.bgtr_savings_contributions
  add column if not exists income_id uuid null references public.bgtr_transactions(id) on delete cascade;

alter table public.bgtr_savings_contributions
  add column if not exists amount numeric null;

alter table public.bgtr_savings_contributions
  add column if not exists user_id bigint null;

alter table public.bgtr_savings_contributions
  add column if not exists goal_id uuid null references public.bgtr_savings_goals(id) on delete cascade;

alter table public.bgtr_savings_contributions
  add column if not exists created_at timestamptz not null default now();

create index if not exists idx_bgtr_savings_contributions_income_id
  on public.bgtr_savings_contributions (income_id);

create index if not exists idx_bgtr_savings_contributions_goal_id
  on public.bgtr_savings_contributions (goal_id);

-- 4) Investment contributions (new ledger; bgtr_investments remains the investment record)
create table if not exists public.bgtr_investment_contributions (
  id uuid primary key default gen_random_uuid(),
  user_id bigint not null,
  investment_id uuid not null references public.bgtr_investments(id) on delete cascade,
  income_id uuid null references public.bgtr_transactions(id) on delete cascade,
  amount numeric not null check (amount > 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_bgtr_investment_contributions_income_id
  on public.bgtr_investment_contributions (income_id);

create index if not exists idx_bgtr_investment_contributions_investment_id
  on public.bgtr_investment_contributions (investment_id);

alter table public.bgtr_investment_contributions enable row level security;
drop policy if exists "allow_client_access" on public.bgtr_investment_contributions;
create policy "allow_client_access" on public.bgtr_investment_contributions
  for all to anon, authenticated using (true) with check (true);

-- 5) Account balances view: income uses remaining amount (income - savings allocations - investment allocations).
-- Expenses are unchanged. Savings/investment allocations are NOT expenses.
-- NOTE: This replaces bgtr_account_balances. Verify column names/types match your existing view before running.
-- DROP+CREATE is used because CREATE OR REPLACE cannot change existing column types.
drop view if exists public.bgtr_account_balances;
create view public.bgtr_account_balances as
with income_allocations as (
  select
    t.id as income_id,
    coalesce(s.savings_total, 0) as savings_total,
    coalesce(i.invest_total, 0) as invest_total
  from public.bgtr_transactions t
  left join (
    select income_id, sum(amount) as savings_total
    from public.bgtr_savings_contributions
    where income_id is not null
    group by income_id
  ) s on s.income_id = t.id
  left join (
    select income_id, sum(amount) as invest_total
    from public.bgtr_investment_contributions
    where income_id is not null
    group by income_id
  ) i on i.income_id = t.id
  where t.type = 'income'
),
txn_effect as (
  select
    t.account_id,
    case
      when t.type = 'income' then
        t.amount - coalesce(a.savings_total, 0) - coalesce(a.invest_total, 0)
      when t.type = 'expense' then
        -t.amount
      else 0
    end as delta
  from public.bgtr_transactions t
  left join income_allocations a on a.income_id = t.id
)
select
  acc.id,
  acc.user_id,
  acc.name,
  acc.is_default,
  acc.is_archived,
  acc.created_at,
  coalesce(sum(te.delta), 0) as balance,
  count(te.account_id) as transaction_count
from public.bgtr_accounts acc
left join txn_effect te on te.account_id = acc.id
group by acc.id, acc.user_id, acc.name, acc.is_default, acc.is_archived, acc.created_at;

commit;
