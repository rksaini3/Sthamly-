-- Team ke liye email se sadasya dhoondhna. Email sirf auth.users mein hai, profiles mein nahi.
-- Function sirf worker (service_role) chala sakta hai; koi aur role email nahi padh sakta.
-- Sirf poora (exact) email milne par id; partial ya list wali search nahi.

create or replace function sthamly_v3.find_user_id_by_email(p_email text)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select id from auth.users where lower(email) = lower(p_email) limit 1;
$$;

revoke all on function sthamly_v3.find_user_id_by_email(text) from public, anon, authenticated;
grant execute on function sthamly_v3.find_user_id_by_email(text) to service_role;
