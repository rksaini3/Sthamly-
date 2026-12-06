-- Sthamly: याददाश्त (memory). User खुद "याद रखो: ..." लिखकर या settings से बात सहेजता है।
-- सिर्फ worker (service role) पढ़ता/लिखता है; client से सीधी access नहीं (RLS on, policy नहीं)।
-- memory_enabled बंद हो तो ये बातें chat में नहीं जातीं, पर list और delete हमेशा उपलब्ध रहते हैं।

create table if not exists sthamly_v3.user_memories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  content text not null check (char_length(content) between 1 and 300),
  created_at timestamptz not null default now()
);

create index if not exists user_memories_user_created_idx
  on sthamly_v3.user_memories (user_id, created_at desc);

alter table sthamly_v3.user_memories enable row level security;
