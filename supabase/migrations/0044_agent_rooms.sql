-- Sthamly: Agent Room. Kuch dost apne agents ke saath ek topic par charcha karte hain.
-- Room code (unguessable) invite link mein jaata hai. Members ke agents ka nirdesh (instructions)
-- sirf worker padhta hai; kisi member ko wapas nahi bheja jaata. Sirf worker (service role) access.

create table if not exists sthamly_v3.agent_rooms (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  code text not null unique check (char_length(code) between 20 and 64),
  topic text not null check (char_length(topic) between 1 and 300),
  status text not null default 'open' check (status in ('open', 'closed')),
  rounds_done integer not null default 0,
  verdict text,
  verdict_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists sthamly_v3.agent_room_members (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references sthamly_v3.agent_rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null default 'दोस्त',
  agent_name text not null default 'सामान्य',
  -- Join ke waqt agent ki COPY. Dusre members ko kabhi nahi dikhti.
  agent_instructions text not null default '',
  language text not null default 'hi',
  joined_at timestamptz not null default now(),
  unique (room_id, user_id)
);

create table if not exists sthamly_v3.agent_room_messages (
  seq bigint generated always as identity primary key,
  room_id uuid not null references sthamly_v3.agent_rooms(id) on delete cascade,
  member_id uuid references sthamly_v3.agent_room_members(id) on delete set null,
  role text not null check (role in ('user', 'agent')),
  speaker text not null,
  content text not null check (char_length(content) between 1 and 4000),
  created_at timestamptz not null default now()
);

create index if not exists agent_room_messages_room_idx on sthamly_v3.agent_room_messages (room_id, seq);
create index if not exists agent_room_members_user_idx on sthamly_v3.agent_room_members (user_id);

alter table sthamly_v3.agent_rooms enable row level security;
alter table sthamly_v3.agent_room_members enable row level security;
alter table sthamly_v3.agent_room_messages enable row level security;
grant select, insert, update, delete on sthamly_v3.agent_rooms to service_role;
grant select, insert, update, delete on sthamly_v3.agent_room_members to service_role;
grant select, insert, update, delete on sthamly_v3.agent_room_messages to service_role;
