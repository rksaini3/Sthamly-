-- Sthamly: device ke readings (sensor ya wearable se number + time). Device apni API key se bhejta hai.
-- Sirf worker (service role) padhta/likhta hai, isliye koi direct client policy nahi.

create table if not exists sthamly_v3.device_readings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  key_id uuid not null references sthamly_v3.api_keys(id) on delete cascade,
  device text not null default 'device' check (char_length(device) between 1 and 40),
  value double precision not null,
  recorded_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists device_readings_lookup_idx
  on sthamly_v3.device_readings (user_id, device, recorded_at desc);

alter table sthamly_v3.device_readings enable row level security;
