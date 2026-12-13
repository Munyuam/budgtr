-- Remember which account powers the dashboard banner.
--
-- Adds a nullable preference on bgtr_users that points at one of the user's
-- accounts. When it is null the app falls back to the user's default account.
-- Do NOT run this automatically; review it first, then apply it through the
-- Supabase migration workflow. It must run after 20261213000000_add_accounts.sql.

begin;

-- ---------------------------------------------------------------------------
-- 1. Preference column
-- ---------------------------------------------------------------------------
alter table public.bgtr_users
  add column if not exists dashboard_account_id uuid
  references public.bgtr_accounts(id) on delete set null;

create index if not exists bgtr_users_dashboard_account_id_idx
  on public.bgtr_users (dashboard_account_id);

-- ---------------------------------------------------------------------------
-- 2. Start everyone on their default account
-- ---------------------------------------------------------------------------
update public.bgtr_users as u
set dashboard_account_id = a.id
from public.bgtr_accounts as a
where a.user_id = u.id
  and a.is_default
  and u.dashboard_account_id is null;

commit;
