-- Sthamly: 0009. Chat history ke liye messages table (agar 0008 nahi chali to yahin bana),
-- aur tasveer wale jawab ke liye image_path column. Ye file dobara chalane par safe hai.

-- 1. messages table (0008 ke saath same)
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  provider text,
  model text,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  finish_reason text,
  request_id text,
  created_at timestamptz not null default now()
);

create index if not exists messages_conversation_created_idx
  on public.messages (conversation_id, created_at);

alter table public.messages enable row level security;

-- 2. Tasveer ka storage path (signed link hamesha naya banta hai, path save rehta hai)
alter table public.messages add column if not exists image_path text;

-- 3. plans: daily_creations column (slides, website, document ke liye). Code isse padhta hai,
--    par pehle kisi migration mein nahi tha. Dobara chalane par safe hai.
alter table public.plans add column if not exists daily_creations integer not null default 0;
