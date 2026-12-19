-- RLS policies for budgtr.
--
-- IMPORTANT: The app uses custom PIN auth with the Supabase anon key, not
-- Supabase Auth. There is no auth.uid() for these requests, so row ownership
-- cannot be enforced here. The policies below grant the anon/authenticated
-- roles access required by the current client. This restores functionality
-- but exposes all rows to anyone holding the anon key.
--
-- Recommended follow-up: migrate to Supabase Auth and replace these with
-- ownership policies such as:
--   using ((select auth.uid()) = user_id)
-- and move credential checks into a SECURITY DEFINER RPC.

do $$
declare
  t text;
begin
  foreach t in array array[
    'bgtr_users',
    'bgtr_accounts',
    'bgtr_categories',
    'bgtr_transactions',
    'bgtr_budgets',
    'bgtr_savings_goals',
    'bgtr_savings_contributions',
    'bgtr_investments',
    'bgtr_investment_contributions',
    'bgtr_income_allocations'
  ]
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "allow_client_access" on public.%I', t);
    execute format(
      'create policy "allow_client_access" on public.%I for all to anon, authenticated using (true) with check (true)',
      t
    );
  end loop;
end
$$;
