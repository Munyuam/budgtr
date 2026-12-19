-- Budgtr: unified income allocations + auto-budget funding support
-- Safe to run after 20261217_income_budget_allocations.sql.
-- Review before running. Additive / nullable-safe.

begin;

-- 1) Unified allocations table (source of truth for income reductions)
create table if not exists public.bgtr_income_allocations (
  id uuid primary key default gen_random_uuid(),
  user_id bigint not null,
  income_id uuid not null references public.bgtr_transactions(id) on delete cascade,
  budget_id uuid null references public.bgtr_budgets(id) on delete cascade,
  goal_id uuid null references public.bgtr_savings_goals(id) on delete cascade,
  investment_id uuid null references public.bgtr_investments(id) on delete cascade,
  amount numeric not null check (amount > 0),
  created_at timestamptz not null default now(),
  constraint bgtr_income_allocations_one_target check (
    (case when budget_id is not null then 1 else 0 end) +
    (case when goal_id is not null then 1 else 0 end) +
    (case when investment_id is not null then 1 else 0 end) = 1
  )
);

create index if not exists idx_bgtr_income_allocations_income_id
  on public.bgtr_income_allocations (income_id);
create index if not exists idx_bgtr_income_allocations_budget_id
  on public.bgtr_income_allocations (budget_id);
create index if not exists idx_bgtr_income_allocations_goal_id
  on public.bgtr_income_allocations (goal_id);
create index if not exists idx_bgtr_income_allocations_investment_id
  on public.bgtr_income_allocations (investment_id);
create index if not exists idx_bgtr_income_allocations_user_id
  on public.bgtr_income_allocations (user_id);

-- DB guard: total allocations cannot exceed the income amount.
create or replace function public.bgtr_check_allocation_limit()
returns trigger
language plpgsql
as $$
declare
  income_amount numeric;
  allocated_total numeric;
begin
  if new.income_id is null or new.amount is null or new.amount <= 0 then
    return new;
  end if;

  select t.amount into income_amount
  from public.bgtr_transactions t
  where t.id = new.income_id;

  if income_amount is null then
    raise exception 'Income row not found for allocation';
  end if;

  select coalesce(sum(a.amount), 0) into allocated_total
  from public.bgtr_income_allocations a
  where a.income_id = new.income_id
    and (tg_op = 'INSERT' or a.id <> new.id);

  if allocated_total + new.amount > income_amount then
    raise exception 'Allocations cannot exceed income amount';
  end if;

  return new;
end;
$$;

drop trigger if exists bgtr_income_allocations_limit on public.bgtr_income_allocations;
create trigger bgtr_income_allocations_limit
before insert or update of amount, income_id on public.bgtr_income_allocations
for each row execute function public.bgtr_check_allocation_limit();

create or replace function public.bgtr_check_income_amount_limit()
returns trigger
language plpgsql
as $$
declare
  allocated_total numeric;
begin
  if new.type <> 'income' then
    return new;
  end if;

  select coalesce(sum(a.amount), 0) into allocated_total
  from public.bgtr_income_allocations a
  where a.income_id = new.id;

  if allocated_total > new.amount then
    raise exception 'Income amount cannot be less than its allocations';
  end if;

  return new;
end;
$$;

drop trigger if exists bgtr_transactions_income_amount_limit on public.bgtr_transactions;
create trigger bgtr_transactions_income_amount_limit
before update of amount on public.bgtr_transactions
for each row execute function public.bgtr_check_income_amount_limit();

alter table public.bgtr_income_allocations enable row level security;
drop policy if exists "allow_client_access" on public.bgtr_income_allocations;
create policy "allow_client_access" on public.bgtr_income_allocations
  for all to anon, authenticated using (true) with check (true);

-- 2) Backfill from existing contribution tables (idempotent)
insert into public.bgtr_income_allocations (user_id, income_id, goal_id, amount, created_at)
select t.user_id, sc.income_id, sc.goal_id, sc.amount, coalesce(sc.created_at, now())
from public.bgtr_savings_contributions sc
join public.bgtr_transactions t on t.id = sc.income_id
where sc.income_id is not null
  and sc.goal_id is not null
  and sc.amount is not null
  and sc.amount > 0
  and not exists (
    select 1 from public.bgtr_income_allocations a
    where a.income_id = sc.income_id
      and a.goal_id = sc.goal_id
      and a.amount = sc.amount
  );

insert into public.bgtr_income_allocations (user_id, income_id, investment_id, amount, created_at)
select t.user_id, ic.income_id, ic.investment_id, ic.amount, coalesce(ic.created_at, now())
from public.bgtr_investment_contributions ic
join public.bgtr_transactions t on t.id = ic.income_id
where ic.income_id is not null
  and ic.investment_id is not null
  and ic.amount is not null
  and ic.amount > 0
  and not exists (
    select 1 from public.bgtr_income_allocations a
    where a.income_id = ic.income_id
      and a.investment_id = ic.investment_id
      and a.amount = ic.amount
  );

-- 3) Account balances view: use unified allocations (income remaining = income - allocations)
drop view if exists public.bgtr_account_balances;
create view public.bgtr_account_balances as
with income_allocations as (
  select
    income_id,
    sum(amount) as allocated_total
  from public.bgtr_income_allocations
  group by income_id
),
txn_effect as (
  select
    t.account_id,
    case
      when t.type = 'income' then
        t.amount - coalesce(a.allocated_total, 0)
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
