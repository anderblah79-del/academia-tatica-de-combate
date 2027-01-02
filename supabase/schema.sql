-- Execute este SQL no SQL Editor do seu projeto Supabase.
create extension if not exists pgcrypto;

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  phone text,
  modality text,
  belt text,
  monthly_fee numeric(10,2) not null default 0,
  due_day int not null default 10 check (due_day between 1 and 31),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.finance_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  student_id uuid references public.students(id) on delete set null,
  type text not null check (type in ('income','expense','pending')),
  category text not null,
  description text not null,
  amount numeric(10,2) not null check (amount > 0),
  entry_date date not null,
  created_at timestamptz not null default now(),
  auto_generated boolean not null default false,
  cancelled_at timestamptz
);

alter table public.students enable row level security;
alter table public.finance_entries enable row level security;

create policy "owner manages students" on public.students
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "owner manages finance" on public.finance_entries
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create index if not exists students_user_idx on public.students(user_id);
create index if not exists finance_user_date_idx on public.finance_entries(user_id,entry_date);
create index if not exists finance_pending_idx on public.finance_entries(type,entry_date);
