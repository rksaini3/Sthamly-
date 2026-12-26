-- 0053: profiles.role ab sirf 'general' (ya null) ho sakta hai.
-- Purane rol (seller, financial, creator, study) hata diye gaye hain: unhe 'general' par le jaate hain.
-- NOTE: Ye migration abhi production par NAHI lagaya gaya hai. Lagane se pehle maalik ki saaf manzoor chahiye.

update sthamly_v3.profiles
  set role = 'general'
  where role in ('seller', 'financial', 'creator', 'study');

alter table sthamly_v3.profiles drop constraint if exists profiles_role_check;

alter table sthamly_v3.profiles
  add constraint profiles_role_check
  check (role is null or role = 'general');
