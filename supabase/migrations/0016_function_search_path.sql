-- Sthamly: public aur sthamly_v3 ke functions par search_path pakka karna (Supabase advisor: function_search_path_mutable).
-- Ye functions SECURITY DEFINER nahi hain, isliye ye sirf hygiene ka fix hai, behaviour nahi badalta:
-- sthamly_v3 pehle, phir public, phir pg_temp. Pehle se jo naam jis schema mein hain, wahi resolve honge.
-- Idempotent: dobara chalne par bhi koi nuksaan nahi.

do $$
declare
  f record;
begin
  for f in
    select p.oid::regprocedure as sig, n.nspname as schema_name
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where (n.nspname = 'public' and p.proname in (
             'set_updated_at', 'global_spend_today_inr', 'user_images_today', 'user_tokens_today'))
       or (n.nspname = 'sthamly_v3' and p.proname in (
             'grant_topup_credits', 'grant_plan_credits', 'spend_credits',
             'user_tokens_today', 'user_images_today', 'live_seconds_today', 'global_spend_today_inr'))
  loop
    execute format('alter function %s set search_path = sthamly_v3, public, pg_temp', f.sig);
  end loop;
end $$;
