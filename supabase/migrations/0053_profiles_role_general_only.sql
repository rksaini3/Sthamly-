-- 0053: profiles.role ab sirf 'general' (ya null) ho sakta hai.
-- Purane rol (seller, financial, creator, study) hata diye gaye hain: unhe 'general' par le jaate hain.
-- Order zaroori hai: pehle purani constraint hatao, phir row badlo, phir nayi constraint lagao.

alter table sthamly_v3.profiles drop constraint if exists profiles_role_check;

update sthamly_v3.profiles
  set role = 'general'
  where role in ('seller', 'financial', 'creator', 'study');

alter table sthamly_v3.profiles
  add constraint profiles_role_check
  check (role is null or role = 'general');
