-- Sthamly: do kaam ek migration mein (Settings page ki "कुछ गड़बड़ हो गई" galtiyan).
--
-- 1) 14 tables par worker (service_role) ko koi permission nahi thi, isliye Supabase "permission denied" deta tha:
--    app reviews, saheji gayi baatein (user_memories), api keys, custom tools, feature flags, promo, referral, push, share links ...
--    Sirf worker padhta/likhta hai (RLS on, policy nahi), isliye service_role ko poori access dete hain.
-- 2) Chat projects (naam + instructions) ki table `projects` naam par banni thi, par us naam par pehle se AI project
--    builder ki table hai (prompt, status, kharch). Isliye chat projects kabhi nahi bane ("column projects.name does not exist").
--    Chat projects ab alag table `chat_projects` mein. conversations.project_id ab isi ko point karta hai.
--    (Abhi koi conversation project se judi nahi hai, to koi data nahi badalta.)

grant select, insert, update, delete on
  sthamly_v3.api_keys,
  sthamly_v3.api_usage,
  sthamly_v3.app_reviews,
  sthamly_v3.custom_tools,
  sthamly_v3.device_readings,
  sthamly_v3.feature_flags,
  sthamly_v3.forecast_runs,
  sthamly_v3.promo_codes,
  sthamly_v3.promo_redemptions,
  sthamly_v3.push_subscriptions,
  sthamly_v3.referral_codes,
  sthamly_v3.referrals,
  sthamly_v3.share_links,
  sthamly_v3.user_memories
to service_role;

-- tool_audit_log par select/insert pehle se hai, baaki audit table append-only rehti hai: use nahi chhedte.

create table if not exists sthamly_v3.chat_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  instructions text not null default '' check (char_length(instructions) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists chat_projects_user_idx on sthamly_v3.chat_projects (user_id, created_at);

alter table sthamly_v3.chat_projects enable row level security;
grant select, insert, update, delete on sthamly_v3.chat_projects to service_role;

-- conversations.project_id ko galat table (builder ke projects) se hata kar chat_projects par lagao.
alter table sthamly_v3.conversations drop constraint if exists conversations_project_id_fkey;
alter table sthamly_v3.conversations
  add constraint conversations_project_id_fkey
  foreign key (project_id) references sthamly_v3.chat_projects(id) on delete set null;
