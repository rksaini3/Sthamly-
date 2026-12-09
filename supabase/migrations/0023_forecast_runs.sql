-- Sthamly: anumaan ke saved runs. User anumaan save karta hai, baad mein asli aankde bharta hai.
-- Accuracy isi se nikalti hai. Sirf worker (service role) padhta/likhta hai.

create table if not exists sthamly_v3.forecast_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null default 'अनुमान' check (char_length(label) between 1 and 60),
  method text not null check (method in ('naive', 'avg', 'trend')),
  predicted double precision[] not null check (array_length(predicted, 1) between 1 and 12),
  actual double precision[],
  created_at timestamptz not null default now(),
  scored_at timestamptz
);

create index if not exists forecast_runs_user_idx on sthamly_v3.forecast_runs (user_id, created_at desc);

alter table sthamly_v3.forecast_runs enable row level security;
