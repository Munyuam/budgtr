-- Budgtr: optional budget name/description for clearer allocation selection
-- Safe/additive. Review before running.

begin;

alter table public.bgtr_budgets
  add column if not exists name text null;

commit;
