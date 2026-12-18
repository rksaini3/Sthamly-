-- 0041: WhatsApp channel. WhatsApp number (wa_id) ko Sthamly ke user se jodna.
-- Link code ka sirf hash rakhte hain; code 10 minute mein khatam. Service role hi likhta/padhta hai.

create table if not exists sthamly_v3.whatsapp_links (
  wa_id text primary key check (wa_id ~ '^[0-9]{6,20}$'),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  linked_at timestamptz not null default now()
);

create table if not exists sthamly_v3.whatsapp_link_codes (
  code_hash text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists whatsapp_link_codes_user_idx on sthamly_v3.whatsapp_link_codes (user_id);

alter table sthamly_v3.whatsapp_links enable row level security;
alter table sthamly_v3.whatsapp_link_codes enable row level security;

grant select, insert, update, delete on sthamly_v3.whatsapp_links to service_role;
grant select, insert, update, delete on sthamly_v3.whatsapp_link_codes to service_role;
