-- Sthamly: ऐप की समीक्षा (1-5 स्टार + छोटा कमेंट). हर यूज़र की एक ही समीक्षा (बदल सकता है).
-- is_public = false: admin मंज़ूरी के बाद ही सार्वजनिक दिखेगी। सिर्फ़ worker (service role) से पहुँच।
create table if not exists sthamly_v3.app_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  comment text check (comment is null or char_length(comment) <= 500),
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists app_reviews_public_idx on sthamly_v3.app_reviews (is_public, rating);

alter table sthamly_v3.app_reviews enable row level security;
