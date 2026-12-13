-- Accounts for Budgtr.
--
-- Adds first-class accounts, links every transaction to exactly one account,
-- and exposes a calculated balance view. Do NOT run this automatically; review
-- it first, then apply it through the Supabase migration workflow.
--
-- Types match the existing schema:
--   bgtr_users.id            -> integer
--   bgtr_transactions.id     -> uuid
--   bgtr_transactions.user_id-> integer

begin;

-- ---------------------------------------------------------------------------
-- 1. Accounts table
-- ---------------------------------------------------------------------------
create table if not exists public.bgtr_accounts (
  id         uuid primary key default gen_random_uuid(),
  user_id    integer not null references public.bgtr_users(id) on delete cascade,
  name       text not null check (length(btrim(name)) > 0),
  is_default boolean not null default false,
  is_archived boolean not null default false,
  created_at timestamptz not null default now()
);

-- One default account per user.
create unique index if not exists bgtr_accounts_one_default_per_user
  on public.bgtr_accounts (user_id)
  where is_default;

create index if not exists bgtr_accounts_user_id_idx
  on public.bgtr_accounts (user_id);

-- ---------------------------------------------------------------------------
-- 2. Link transactions to an account
-- ---------------------------------------------------------------------------
alter table public.bgtr_transactions
  add column if not exists account_id uuid;

create index if not exists bgtr_transactions_account_id_idx
  on public.bgtr_transactions (account_id);

-- Create a "Main Account" for every existing user, then assign all of their
-- existing transactions to it so balances do not change.
insert into public.bgtr_accounts (user_id, name, is_default)
select u.id, 'Main Account', true
from public.bgtr_users u
where not exists (
  select 1
  from public.bgtr_accounts a
  where a.user_id = u.id
    and a.is_default
);

update public.bgtr_transactions t
set account_id = a.id
from public.bgtr_accounts a
where t.account_id is null
  and a.user_id = t.user_id
  and a.is_default;

-- Refuse to make account_id required if any transaction could not be assigned.
do $$
begin
  if exists (select 1 from public.bgtr_transactions where account_id is null) then
    raise exception 'Cannot make bgtr_transactions.account_id required: some transactions have no matching user/account';
  end if;
end
$$;

alter table public.bgtr_transactions
  alter column account_id set not null;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'bgtr_transactions_account_id_fkey'
  ) then
    alter table public.bgtr_transactions
      add constraint bgtr_transactions_account_id_fkey
      foreign key (account_id) references public.bgtr_accounts(id) on delete restrict;
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- 3. Calculated balances (never stored)
-- ---------------------------------------------------------------------------
create or replace view public.bgtr_account_balances
with (security_invoker = true)
as
select
  a.id,
  a.user_id,
  a.name,
  a.is_default,
  a.is_archived,
  a.created_at,
  coalesce(
    sum(
      case
        when t.type = 'income' then t.amount
        when t.type = 'expense' then -t.amount
        else 0
      end
    ),
    0
  )::numeric as balance,
  count(t.id)::bigint as transaction_count
from public.bgtr_accounts a
left join public.bgtr_transactions t on t.account_id = a.id
group by
  a.id,
  a.user_id,
  a.name,
  a.is_default,
  a.is_archived,
  a.created_at;

-- ---------------------------------------------------------------------------
-- 4. Automatically create the default account for new users
-- ---------------------------------------------------------------------------
create or replace function public.create_default_account_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.bgtr_accounts (user_id, name, is_default)
  values (new.id, 'Main Account', true);
  return new;
end;
$$;

drop trigger if exists bgtr_users_create_default_account on public.bgtr_users;
create trigger bgtr_users_create_default_account
after insert on public.bgtr_users
for each row execute function public.create_default_account_for_new_user();

-- ---------------------------------------------------------------------------
-- 5. The default account can be renamed but never deleted
-- ---------------------------------------------------------------------------
create or replace function public.prevent_default_account_delete()
returns trigger
language plpgsql
as $$
begin
  if old.is_default then
    raise exception 'The default account cannot be deleted';
  end if;
  return old;
end;
$$;

drop trigger if exists bgtr_accounts_prevent_default_delete on public.bgtr_accounts;
create trigger bgtr_accounts_prevent_default_delete
before delete on public.bgtr_accounts
for each row execute function public.prevent_default_account_delete();

-- ---------------------------------------------------------------------------
-- 6. RLS (same shape as the other Budgtr tables)
-- ---------------------------------------------------------------------------
alter table public.bgtr_accounts enable row level security;

drop policy if exists "allow_client_access" on public.bgtr_accounts;
create policy "allow_client_access" on public.bgtr_accounts
  for all to anon, authenticated
  using (true)
  with check (true);

grant select, insert, update, delete on public.bgtr_accounts to anon, authenticated;
grant select on public.bgtr_account_balances to anon, authenticated;

commit;
