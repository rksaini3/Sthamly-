-- Sthamly: Partner table (CSC, CA, वकील) aur expert leads.
-- Sirf worker (service role) padhta aur likhta hai. App seedha table nahi chhuta: sab kuch /api/experts se.
-- Phone number kabhi list mein nahi jaata; sirf lead banne ke baad, us user ko, consent ke baad.

create table if not exists sthamly_v3.partners (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  category text not null check (category in ('csc', 'ca', 'lawyer')),
  city text not null check (char_length(city) between 2 and 60),
  pincode text null check (pincode is null or pincode ~ '^[0-9]{6}$'),
  -- Country code ke saath, sirf digits (jaise 919876543210). wa.me ke liye.
  whatsapp text not null check (whatsapp ~ '^[0-9]{10,13}$'),
  specialty text not null default '' check (char_length(specialty) <= 120),
  verified boolean not null default false,
  status text not null default 'inactive' check (status in ('active', 'inactive')),
  rating_sum integer not null default 0 check (rating_sum >= 0),
  rating_count integer not null default 0 check (rating_count >= 0),
  created_at timestamptz not null default now()
);

create index if not exists partners_city_idx on sthamly_v3.partners (lower(city), status);
create index if not exists partners_pincode_idx on sthamly_v3.partners (pincode, status);

create table if not exists sthamly_v3.expert_leads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  partner_id uuid not null references sthamly_v3.partners(id) on delete cascade,
  question text not null check (char_length(question) between 1 and 300),
  rating smallint null check (rating is null or rating between 1 and 5),
  rated_at timestamptz null,
  created_at timestamptz not null default now()
);

create index if not exists expert_leads_user_idx on sthamly_v3.expert_leads (user_id, created_at desc);

alter table sthamly_v3.partners enable row level security;
alter table sthamly_v3.expert_leads enable row level security;

grant select, insert, update, delete on sthamly_v3.partners to service_role;
grant select, insert, update, delete on sthamly_v3.expert_leads to service_role;
