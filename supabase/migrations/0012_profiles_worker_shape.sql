-- Sthamly: 0012. 'profiles' table ko worker ke shape se milana. Additive hai: koi column ya data nahi hatata.
-- Pehle ka table purane app ka tha (full_name, phone, city, plan, notebook_auto). Woh columns waise hi rahenge.
-- Worker (routes/user.ts) profiles ko user_id se padhta aur banata hai, aur history_enabled / memory_enabled chahiye.
-- Dobara chalane par safe hai (if not exists / where null).

-- 1. user_id: pehle se id hi auth user ki id hai, use copy karte hain.
alter table public.profiles add column if not exists user_id uuid;
update public.profiles set user_id = id where user_id is null;
create unique index if not exists profiles_user_id_key on public.profiles (user_id);

-- 2. Worker ke columns
alter table public.profiles add column if not exists display_name text;
alter table public.profiles add column if not exists avatar_url text;
alter table public.profiles add column if not exists history_enabled boolean not null default true;
alter table public.profiles add column if not exists memory_enabled boolean not null default false;
alter table public.profiles add column if not exists updated_at timestamptz not null default now();

-- 3. Purane naam ko display_name mein (khaali ho to)
update public.profiles
  set display_name = full_name
  where display_name is null and full_name is not null;

-- 4. Bhasha khaali ho to hindi
update public.profiles set language = 'hi' where language is null;
