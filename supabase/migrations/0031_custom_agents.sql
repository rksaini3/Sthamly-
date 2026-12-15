-- Sthamly: कस्टम AI एजेंट. हर एजेंट = नाम + निर्देश. प्लान के हिसाब से संख्या worker में enforce होती है
-- (free/basic: 1, pro/super: असीमित). सिर्फ़ worker (service role) पढ़ता/लिखता है (RLS on, policy नहीं).

create table if not exists sthamly_v3.custom_agents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  instructions text not null default '' check (char_length(instructions) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists custom_agents_user_idx on sthamly_v3.custom_agents (user_id, created_at);

alter table sthamly_v3.custom_agents enable row level security;
