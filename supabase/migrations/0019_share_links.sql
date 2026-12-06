-- Sthamly: chat share link. Owner ek chat ka link banata hai; link par ek SNAPSHOT dikhta hai
-- (share ke waqt tak ki baatein). Snapshot mein sirf role aur text; tasveer, file ya id nahi.
-- Sirf worker (service role) padhta/likhta hai (RLS on, policy nahi). Revoke = revoked_at set.

create table if not exists sthamly_v3.share_links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  conversation_id uuid not null,
  token text not null unique check (char_length(token) between 20 and 64),
  title text not null default 'Sthamly चैट',
  snapshot jsonb not null,
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);

-- Ek chat ka sirf ek active link.
create unique index if not exists share_links_one_active_per_chat
  on sthamly_v3.share_links (user_id, conversation_id)
  where revoked_at is null;

alter table sthamly_v3.share_links enable row level security;
