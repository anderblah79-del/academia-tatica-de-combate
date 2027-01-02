-- Execute no SQL Editor do Supabase para habilitar cobranças mensais automáticas.
alter table public.finance_entries
  add column if not exists auto_generated boolean not null default false,
  add column if not exists cancelled_at timestamptz;

create unique index if not exists finance_auto_monthly_unique
  on public.finance_entries(user_id, student_id, entry_date)
  where auto_generated = true and student_id is not null;
