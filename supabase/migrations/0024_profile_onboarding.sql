-- Sthamly: onboarding mein role aur bhasha ek baar puchi jaati hai aur server par save hoti hai.
-- Purane users pehle se set hain, isliye unhe onboarding dobara nahi dikhega (default true).
-- Naye rows (insert) ke liye onboarded default false rakha gaya hai.

alter table sthamly_v3.profiles
  add column if not exists role text,
  add column if not exists lang_choice text not null default 'auto',
  add column if not exists onboarded boolean not null default true;

alter table sthamly_v3.profiles
  add constraint profiles_role_check check (role is null or role in ('seller', 'financial', 'creator', 'study'));

alter table sthamly_v3.profiles
  add constraint profiles_lang_choice_check check (lang_choice in ('auto', 'hi', 'hinglish', 'en'));

alter table sthamly_v3.profiles alter column onboarded set default false;
