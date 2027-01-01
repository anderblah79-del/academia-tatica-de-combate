-- Execute no SQL Editor do Supabase para permitir vencimentos nos dias 29, 30 e 31.
alter table public.students
  drop constraint if exists students_due_day_check;

alter table public.students
  add constraint students_due_day_check check (due_day between 1 and 31);
