-- Sthamly: 0010. Chat ki 'conversations' table. Database mein purana 'conversations' table
-- WhatsApp session ka tha (phone, pending_* columns), isliye chat ke insert/select fail ho rahe the.
-- Purana table naam badal kar 'whatsapp_sessions_legacy' ho jaata hai (data safe). Dobara chalane par safe hai.

-- 1. Purana table (sirf agar 'phone' column wala hi ho) ka naam badlo
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'conversations' and column_name = 'phone'
  ) then
    alter table public.conversations rename to whatsapp_sessions_legacy;
  end if;
end $$;

-- 2. Chat ki conversations table (worker isi shape ko use karta hai)
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  title text not null default 'नई बातचीत',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists conversations_user_updated_idx
  on public.conversations (user_id, updated_at desc);

alter table public.conversations enable row level security;

drop policy if exists conversations_select_own on public.conversations;
create policy conversations_select_own on public.conversations
  for select using (user_id = auth.uid());
