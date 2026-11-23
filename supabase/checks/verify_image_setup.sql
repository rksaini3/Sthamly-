-- Sthamly: image aur outputs ki setup ki jaanch. SIRF PADHTA HAI, kuch nahi badalta.
-- Supabase Dashboard → SQL Editor mein chalayein. Har query ka result dekhein.

-- 1. Bucket 'outputs' hai, uski MIME list mein jpeg, webp, html, markdown hain?
select id, public, file_size_limit, allowed_mime_types
from storage.buckets
where id in ('outputs', 'sthamly-generated');

-- 2. plans table mein daily_images aur daily_creations columns hain?
select column_name
from information_schema.columns
where table_schema = 'public' and table_name = 'plans'
  and column_name in ('daily_images', 'daily_creations');

-- 3. generated_files mein zaroori columns hain? (7 lines aani chahiye)
select column_name
from information_schema.columns
where table_schema = 'public' and table_name = 'generated_files'
  and column_name in ('request_id', 'deleted_at', 'expires_at', 'storage_path', 'status', 'kind', 'title');

-- 4. Worker ke RPC functions hain? (5 aani chahiye)
select routine_name
from information_schema.routines
where routine_schema = 'public'
  and routine_name in ('user_images_today', 'user_creations_today', 'user_tokens_today', 'live_seconds_today', 'global_spend_today_inr');

-- 5. Zaroori tables hain? (sab ke aage NULL nahi hona chahiye)
select
  to_regclass('public.generated_files') as generated_files,
  to_regclass('public.usage_logs') as usage_logs,
  to_regclass('public.projects') as projects,
  to_regclass('public.project_steps') as project_steps,
  to_regclass('public.conversations') as conversations,
  to_regclass('public.messages') as messages;
