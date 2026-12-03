-- Sthamly: tool registry aur audit log. Har tool call pehle yahin se gujarti hai (worker/src/tools/gateway.ts).
-- Sirf worker (service role) padhta aur likhta hai. Naya tool jodne ke liye yahan row daalein; band karne ke liye enabled = false.

create table if not exists sthamly_v3.tool_registry (
  name text primary key check (name ~ '^[a-z][a-z0-9_]{2,60}$'),
  description text not null,
  enabled boolean not null default false,
  roles text[] not null default '{}',
  daily_cap_per_user int not null default 20 check (daily_cap_per_user between 0 and 10000),
  needs_approval boolean not null default true,
  cost_units int not null default 1 check (cost_units >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists sthamly_v3.tool_audit_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid null,
  role text null,
  tool text not null,
  outcome text not null check (outcome in ('ok', 'error', 'disabled', 'forbidden_role', 'daily_cap', 'approval_required', 'unknown_tool')),
  error_code text null,
  duration_ms int null,
  created_at timestamptz not null default now()
);

create index if not exists tool_audit_log_tool_idx on sthamly_v3.tool_audit_log (tool, created_at desc);
create index if not exists tool_audit_log_user_idx on sthamly_v3.tool_audit_log (user_id, created_at desc);

alter table sthamly_v3.tool_registry enable row level security;
alter table sthamly_v3.tool_audit_log enable row level security;

grant select, insert, update, delete on sthamly_v3.tool_registry to service_role;
grant select, insert on sthamly_v3.tool_audit_log to service_role;

-- Shuruaati tools: dono sirf padhne wale hain (koi paisa ya message nahi), isliye approval zaroori nahi.
insert into sthamly_v3.tool_registry (name, description, enabled, roles, daily_cap_per_user, needs_approval, cost_units)
values
  ('farm_mandi_prices', 'Agmarknet se mandi ke taaze bhaav (fasal + rajya/zile se)', true, '{farmer}', 30, false, 1),
  ('farm_weather_forecast', 'Open-Meteo se 7 din ka mausam aur barish', true, '{farmer}', 30, false, 1)
on conflict (name) do nothing;
