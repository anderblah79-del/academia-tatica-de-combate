-- Atualização segura: mantém alunos e lançamentos já cadastrados.
-- Execute no SQL Editor do Supabase apenas uma vez.
alter table public.finance_entries
  add column if not exists payment_method text,
  add column if not exists paid_at timestamptz,
  add column if not exists installment_number integer,
  add column if not exists installment_total integer,
  add column if not exists installment_group uuid;

-- Valores antigos continuam válidos. Novas cobranças usam apenas as três categorias abaixo.
create index if not exists finance_pending_due_idx
  on public.finance_entries(user_id, type, entry_date);

-- A coluna modality fica preservada para compatibilidade, mas o app passa a preencher Krav Maga.
