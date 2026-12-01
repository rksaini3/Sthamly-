-- Plan tiers: Basic (database mein 'plus'), Pro ('pro'), Super ('super').
-- Chalane se pehle 0003_credits.sql chal chuki honi chahiye (monthly_credits column wahin se hai).
-- Dobara chalane par bhi safe hai.

-- 1. model_registry.min_plan mein 'super' allowed. Purani check (kisi bhi naam ki) hatakar nayi lagti hai.
do $$
declare
  c record;
begin
  for c in
    select con.conname
    from pg_constraint con
    join pg_class t on t.oid = con.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'sthamly_v3'
      and t.relname = 'model_registry'
      and con.contype = 'c'
      and pg_get_constraintdef(con.oid) ilike '%min_plan%'
  loop
    execute format('alter table sthamly_v3.model_registry drop constraint %I', c.conname);
  end loop;
end $$;

alter table sthamly_v3.model_registry
  add constraint model_registry_min_plan_check
  check (min_plan in ('free', 'plus', 'pro', 'super'));

-- 2. Super plan ki row. Limits pro wali se copy hoti hain (admin baad mein badal sakta hai).
--    Pehle se row ho to kuch nahi badalta.
insert into sthamly_v3.plans (
  plan, active, daily_tokens, max_output_tokens, daily_live_minutes,
  connector_count, file_limit_per_day, daily_images, daily_creations
)
select
  'super', active, daily_tokens, max_output_tokens, daily_live_minutes,
  connector_count, file_limit_per_day, daily_images, daily_creations
from sthamly_v3.plans
where plan = 'pro'
on conflict (plan) do nothing;

-- 3. Har plan ke monthly credits (Basic ₹199 = 1,000; Pro ₹499 = 3,000; Super ₹1,499 = 12,000).
--    Free ko credits trial aur quick try se milte hain, isliye free ke liye 0.
update sthamly_v3.plans set monthly_credits = 1000 where plan = 'plus';
update sthamly_v3.plans set monthly_credits = 3000 where plan = 'pro';
update sthamly_v3.plans set monthly_credits = 12000 where plan = 'super';
