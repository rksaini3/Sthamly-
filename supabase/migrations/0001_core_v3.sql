-- Sthamly: 0001. Core schema 'sthamly_v3'.
-- Worker isi schema par padhta aur likhta hai (worker/src/supabase.ts, SCHEMA = "sthamly_v3").
-- Ye file repo mein pehle nahi thi (README dekhein). Pichhli migrations (0008 se 0012) bina schema ke
-- 'public' mein chalin, isliye worker ko unki tables nahi milti thi. Ye file usi kami ko bharti hai.
--
-- Rules:
--  - Additive hai: koi table, column ya data nahi hatata. Existing table mein sirf missing columns jodta hai.
--  - Dobara chalane par safe hai (if not exists / add column if not exists / drop policy if exists).
--  - Client (authenticated) sirf apna data PADH sakta hai (RLS). Likhna sirf Worker (service_role) karta hai.
--  - plans mein limits ka koi default nahi: plan row na ho to Worker saaf error deta hai, galat 0 limit nahi lagti.
--
-- Ye file sirf tables aur policies banati hai. Plans ki rows (free, plus, pro) yahan nahi hain: unhe
-- admin tay karega (README: plans table). Models ki starting rows 0011 se yahan bhi hain.

create schema if not exists sthamly_v3;

-- ============================================================
-- 0. Pehle se bani tables mein 'id', 'created_at', 'updated_at' ke default jodo.
-- Kuch purani tables mein default nahi hota, aur Worker ka insert id ya time nahi bhejta.
-- Null id / time wali rows ko bhi bharta hai. Naye (abhi na bane) tables par ye kuch nahi karta.
-- ============================================================
do $$
declare
  r record;
begin
  for r in
    select table_name, column_name, data_type
    from information_schema.columns
    where table_schema = 'sthamly_v3'
      and table_name in (
        'profiles', 'subscriptions', 'model_registry', 'conversations', 'messages',
        'usage_logs', 'generated_files', 'projects', 'project_steps', 'voice_sessions'
      )
      and column_name in ('id', 'created_at', 'updated_at')
      and column_default is null
  loop
    if r.column_name = 'id' and r.data_type = 'uuid' then
      execute format('update sthamly_v3.%I set id = gen_random_uuid() where id is null', r.table_name);
      execute format('alter table sthamly_v3.%I alter column id set default gen_random_uuid()', r.table_name);
    elsif r.column_name = 'id' and r.data_type = 'text' then
      execute format('update sthamly_v3.%I set id = gen_random_uuid()::text where id is null', r.table_name);
      execute format('alter table sthamly_v3.%I alter column id set default gen_random_uuid()::text', r.table_name);
    elsif r.column_name in ('created_at', 'updated_at') and r.data_type like 'timestamp%' then
      execute format('update sthamly_v3.%I set %I = now() where %I is null', r.table_name, r.column_name, r.column_name);
      execute format('alter table sthamly_v3.%I alter column %I set default now()', r.table_name, r.column_name);
    else
      raise notice 'sthamly_v3.% . % (%): default haath se dekhein', r.table_name, r.column_name, r.data_type;
    end if;
  end loop;
end $$;

-- ============================================================
-- 1. profiles: ek user, ek row. Worker readProfile isi mein 'id' aur 'user_id' dono bharta hai.
-- ============================================================
create table if not exists sthamly_v3.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  display_name text,
  avatar_url text,
  language text not null default 'hi' check (language in ('hi', 'hinglish', 'en')),
  history_enabled boolean not null default true,
  memory_enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table sthamly_v3.profiles add column if not exists user_id uuid;
alter table sthamly_v3.profiles add column if not exists display_name text;
alter table sthamly_v3.profiles add column if not exists avatar_url text;
alter table sthamly_v3.profiles add column if not exists language text not null default 'hi';
alter table sthamly_v3.profiles add column if not exists history_enabled boolean not null default true;
alter table sthamly_v3.profiles add column if not exists memory_enabled boolean not null default false;
alter table sthamly_v3.profiles add column if not exists created_at timestamptz not null default now();
alter table sthamly_v3.profiles add column if not exists updated_at timestamptz not null default now();
create unique index if not exists profiles_user_id_key on sthamly_v3.profiles (user_id);

-- ============================================================
-- 2. subscriptions: user ka plan. Worker plan.ts aur user.ts padhte hain.
-- ============================================================
create table if not exists sthamly_v3.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  plan text not null default 'free',
  status text not null default 'active' check (status in ('active', 'past_due', 'cancelled')),
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table sthamly_v3.subscriptions add column if not exists user_id uuid;
alter table sthamly_v3.subscriptions add column if not exists plan text not null default 'free';
alter table sthamly_v3.subscriptions add column if not exists status text not null default 'active';
alter table sthamly_v3.subscriptions add column if not exists current_period_end timestamptz;
create index if not exists subscriptions_user_idx on sthamly_v3.subscriptions (user_id);

-- ============================================================
-- 3. plans: har plan ki limits. Worker plan.ts aur create/images padhte hain.
-- Limits par default nahi (0 nahi), taaki galat chhoti limit chupchaap na lage.
-- ============================================================
create table if not exists sthamly_v3.plans (
  plan text primary key,
  active boolean not null default true,
  daily_tokens integer,
  max_output_tokens integer,
  daily_live_minutes integer,
  connector_count integer,
  file_limit_per_day integer,
  daily_images integer,
  daily_creations integer,
  created_at timestamptz not null default now()
);
alter table sthamly_v3.plans add column if not exists active boolean not null default true;
alter table sthamly_v3.plans add column if not exists daily_images integer;
alter table sthamly_v3.plans add column if not exists daily_creations integer;

-- ============================================================
-- 4. model_registry: chat ke models. Worker providers/router.ts padhta hai.
-- ============================================================
create table if not exists sthamly_v3.model_registry (
  id uuid primary key default gen_random_uuid(),
  provider text not null check (provider in ('groq', 'gemini')),
  model text not null,
  tier text not null default 'standard' check (tier in ('cheap', 'standard', 'strong')),
  supports_hindi boolean not null default true,
  price_in_usd_per_mtok numeric not null default 0,
  price_out_usd_per_mtok numeric not null default 0,
  min_plan text not null default 'free' check (min_plan in ('free', 'plus', 'pro')),
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  unique (provider, model)
);

-- Pehle se bani table mein columns aur unique key jodo. ON CONFLICT (provider, model) ke liye ye zaroori hai
-- (error 42P10 isi se aata hai). Duplicate rows ho to ye index nahi banega: pehle unhe dekhein.
alter table sthamly_v3.model_registry add column if not exists provider text;
alter table sthamly_v3.model_registry add column if not exists model text;
alter table sthamly_v3.model_registry add column if not exists tier text not null default 'standard';
alter table sthamly_v3.model_registry add column if not exists supports_hindi boolean not null default true;
alter table sthamly_v3.model_registry add column if not exists price_in_usd_per_mtok numeric not null default 0;
alter table sthamly_v3.model_registry add column if not exists price_out_usd_per_mtok numeric not null default 0;
alter table sthamly_v3.model_registry add column if not exists min_plan text not null default 'free';
alter table sthamly_v3.model_registry add column if not exists enabled boolean not null default true;
alter table sthamly_v3.model_registry add column if not exists created_at timestamptz not null default now();
create unique index if not exists model_registry_provider_model_key
  on sthamly_v3.model_registry (provider, model);

-- Shuruaat ke models (0011 se). Keemat VERIFY karein. Dobara chalane par kuch nahi tootega.
insert into sthamly_v3.model_registry
  (provider, model, tier, supports_hindi, price_in_usd_per_mtok, price_out_usd_per_mtok, min_plan, enabled)
values
  ('groq', 'llama-3.1-8b-instant', 'cheap', true, 0.05, 0.08, 'free', true),
  ('groq', 'llama-3.3-70b-versatile', 'standard', true, 0.59, 0.79, 'free', true),
  ('gemini', 'gemini-2.5-flash', 'standard', true, 0.30, 2.50, 'free', true)
on conflict (provider, model) do nothing;

-- ============================================================
-- 5. conversations: chat ki baatein (sidebar ki list).
-- ============================================================
create table if not exists sthamly_v3.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  title text not null default 'नई बातचीत',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table sthamly_v3.conversations add column if not exists user_id uuid;
alter table sthamly_v3.conversations add column if not exists title text not null default 'नई बातचीत';
alter table sthamly_v3.conversations add column if not exists created_at timestamptz not null default now();
alter table sthamly_v3.conversations add column if not exists updated_at timestamptz not null default now();
create index if not exists conversations_user_updated_idx
  on sthamly_v3.conversations (user_id, updated_at desc);

-- ============================================================
-- 6. messages: har sawal aur jawab. Worker chat.ts saveTurn yahin likhta hai.
-- ============================================================
create table if not exists sthamly_v3.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references sthamly_v3.conversations (id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'system')),
  content text not null,
  provider text,
  model text,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  finish_reason text,
  request_id text,
  image_path text,
  created_at timestamptz not null default now()
);
alter table sthamly_v3.messages add column if not exists conversation_id uuid;
alter table sthamly_v3.messages add column if not exists provider text;
alter table sthamly_v3.messages add column if not exists model text;
alter table sthamly_v3.messages add column if not exists input_tokens integer not null default 0;
alter table sthamly_v3.messages add column if not exists output_tokens integer not null default 0;
alter table sthamly_v3.messages add column if not exists finish_reason text;
alter table sthamly_v3.messages add column if not exists request_id text;
alter table sthamly_v3.messages add column if not exists image_path text;
alter table sthamly_v3.messages add column if not exists created_at timestamptz not null default now();
create index if not exists messages_conversation_created_idx
  on sthamly_v3.messages (conversation_id, created_at);

-- ============================================================
-- 7. usage_logs: har AI kaam ka record. request_id unique hai (Worker on_conflict=request_id use karta hai).
-- ============================================================
create table if not exists sthamly_v3.usage_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  request_id text not null,
  feature text not null,
  provider text,
  model text,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  estimated_cost_inr numeric not null default 0,
  created_at timestamptz not null default now()
);
alter table sthamly_v3.usage_logs add column if not exists user_id uuid;
alter table sthamly_v3.usage_logs add column if not exists request_id text;
alter table sthamly_v3.usage_logs add column if not exists feature text;
alter table sthamly_v3.usage_logs add column if not exists provider text;
alter table sthamly_v3.usage_logs add column if not exists model text;
alter table sthamly_v3.usage_logs add column if not exists input_tokens integer not null default 0;
alter table sthamly_v3.usage_logs add column if not exists output_tokens integer not null default 0;
alter table sthamly_v3.usage_logs add column if not exists estimated_cost_inr numeric not null default 0;
alter table sthamly_v3.usage_logs add column if not exists created_at timestamptz not null default now();
create unique index if not exists usage_logs_request_id_key on sthamly_v3.usage_logs (request_id);
create index if not exists usage_logs_user_created_idx on sthamly_v3.usage_logs (user_id, created_at desc);

-- ============================================================
-- 8. generated_files: image, slides, website, document (Worker create/images/image-chat).
-- ============================================================
create table if not exists sthamly_v3.generated_files (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  kind text not null check (kind in ('image', 'slides', 'website', 'document')),
  status text not null default 'pending' check (status in ('pending', 'ready', 'failed')),
  title text not null default 'फ़ाइल',
  request_id text,
  storage_path text,
  mime_type text,
  size_bytes bigint,
  expires_at timestamptz not null default now(),
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);
alter table sthamly_v3.generated_files add column if not exists request_id text;
alter table sthamly_v3.generated_files add column if not exists storage_path text;
alter table sthamly_v3.generated_files add column if not exists mime_type text;
alter table sthamly_v3.generated_files add column if not exists size_bytes bigint;
alter table sthamly_v3.generated_files add column if not exists expires_at timestamptz not null default now();
alter table sthamly_v3.generated_files add column if not exists deleted_at timestamptz;
create index if not exists generated_files_user_idx on sthamly_v3.generated_files (user_id, created_at desc);
create index if not exists generated_files_request_idx on sthamly_v3.generated_files (request_id);

-- ============================================================
-- 9. projects aur project_steps: multi-step kaam (Worker routes/project.ts).
-- ============================================================
create table if not exists sthamly_v3.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  prompt text not null,
  status text not null default 'planned' check (status in ('planned', 'running', 'done', 'failed')),
  estimated_cost_inr numeric not null default 0,
  spent_cost_inr numeric not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists projects_user_idx on sthamly_v3.projects (user_id, created_at desc);

create table if not exists sthamly_v3.project_steps (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references sthamly_v3.projects (id) on delete cascade,
  user_id uuid not null,
  idx integer not null,
  kind text not null check (kind in ('image', 'slides', 'website', 'document')),
  prompt text not null,
  status text not null default 'pending' check (status in ('pending', 'running', 'ready', 'failed')),
  file_id uuid references sthamly_v3.generated_files (id) on delete set null,
  error_code text,
  attempts integer not null default 0,
  started_at timestamptz,
  created_at timestamptz not null default now(),
  unique (project_id, idx)
);
create index if not exists project_steps_project_idx on sthamly_v3.project_steps (project_id, idx);

-- ============================================================
-- 10. voice_sessions: live voice ka session (Worker voice/live-token.ts, routes/voice.ts).
-- ============================================================
create table if not exists sthamly_v3.voice_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  mode text not null default 'live',
  model text,
  status text not null default 'open',
  max_seconds integer not null default 0,
  seconds integer not null default 0,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists voice_sessions_user_idx on sthamly_v3.voice_sessions (user_id, started_at desc);

-- ============================================================
-- 11. RLS: sab tables par chalu. Policies sirf 'apna data padho' ke liye hain.
-- Service role (Worker) RLS bypass karta hai, isliye Worker ko policy ki zaroorat nahi.
-- ============================================================
alter table sthamly_v3.profiles enable row level security;
alter table sthamly_v3.subscriptions enable row level security;
alter table sthamly_v3.plans enable row level security;
alter table sthamly_v3.model_registry enable row level security;
alter table sthamly_v3.conversations enable row level security;
alter table sthamly_v3.messages enable row level security;
alter table sthamly_v3.usage_logs enable row level security;
alter table sthamly_v3.generated_files enable row level security;
alter table sthamly_v3.projects enable row level security;
alter table sthamly_v3.project_steps enable row level security;
alter table sthamly_v3.voice_sessions enable row level security;

drop policy if exists profiles_select_own on sthamly_v3.profiles;
create policy profiles_select_own on sthamly_v3.profiles
  for select using (user_id = auth.uid());

drop policy if exists subscriptions_select_own on sthamly_v3.subscriptions;
create policy subscriptions_select_own on sthamly_v3.subscriptions
  for select using (user_id = auth.uid());

drop policy if exists conversations_select_own on sthamly_v3.conversations;
create policy conversations_select_own on sthamly_v3.conversations
  for select using (user_id = auth.uid());

drop policy if exists messages_select_own on sthamly_v3.messages;
create policy messages_select_own on sthamly_v3.messages
  for select using (
    exists (
      select 1 from sthamly_v3.conversations c
      where c.id = messages.conversation_id and c.user_id = auth.uid()
    )
  );

drop policy if exists usage_logs_select_own on sthamly_v3.usage_logs;
create policy usage_logs_select_own on sthamly_v3.usage_logs
  for select using (user_id = auth.uid());

drop policy if exists generated_files_select_own on sthamly_v3.generated_files;
create policy generated_files_select_own on sthamly_v3.generated_files
  for select using (user_id = auth.uid());

drop policy if exists projects_select_own on sthamly_v3.projects;
create policy projects_select_own on sthamly_v3.projects
  for select using (user_id = auth.uid());

drop policy if exists project_steps_select_own on sthamly_v3.project_steps;
create policy project_steps_select_own on sthamly_v3.project_steps
  for select using (user_id = auth.uid());

drop policy if exists voice_sessions_select_own on sthamly_v3.voice_sessions;
create policy voice_sessions_select_own on sthamly_v3.voice_sessions
  for select using (user_id = auth.uid());

-- Client ke grants. Likhne ke grants nahi (usage, subscription, files Worker likhta hai).
-- Update / delete grant sirf unhi tables par jahan client ko 'koi row nahi' (RLS) milna chahiye:
-- RLS ke bina koi update / delete policy nahi, to ye sirf khaali nateeja deta hai, error nahi.
grant usage on schema sthamly_v3 to anon, authenticated, service_role;

grant select on sthamly_v3.profiles, sthamly_v3.subscriptions, sthamly_v3.conversations,
  sthamly_v3.messages, sthamly_v3.usage_logs, sthamly_v3.generated_files,
  sthamly_v3.projects, sthamly_v3.project_steps, sthamly_v3.voice_sessions
  to authenticated;

grant update, delete on sthamly_v3.profiles, sthamly_v3.conversations, sthamly_v3.messages
  to authenticated;

-- Worker (service role): sab tables par poori access.
grant all on all tables in schema sthamly_v3 to service_role;
