-- Sthamly AI: model_registry table. Chat ka model yahin se chunna jaata hai (worker/src/providers/router.ts).
-- Ye table repo ki kisi migration mein nahi thi, isliye chat har baar 'provider_unavailable' (503) deti thi.
-- Idempotent: dobara chalane par kuch nahi tootega.

create table if not exists public.model_registry (
  id uuid primary key default gen_random_uuid(),
  provider text not null check (provider in ('groq', 'gemini')),
  model text not null,
  tier text not null default 'standard' check (tier in ('cheap', 'standard', 'strong')),
  supports_hindi boolean not null default true,
  price_in_usd_per_mtok numeric not null default 0,
  price_out_usd_per_mtok numeric not null default 0,
  min_plan text not null default 'free' check (min_plan in ('free', 'plus', 'pro')),
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  unique (provider, model)
);

-- RLS on: worker service role se padhta hai (RLS bypass). App ke users ko direct access nahi.
alter table public.model_registry enable row level security;

-- Shuruaat ke models. Keemat VERIFY karein (Groq / Google ke current price page se).
insert into public.model_registry
  (provider, model, tier, supports_hindi, price_in_usd_per_mtok, price_out_usd_per_mtok, min_plan, enabled)
values
  ('groq', 'llama-3.1-8b-instant', 'cheap', true, 0.05, 0.08, 'free', true),
  ('groq', 'llama-3.3-70b-versatile', 'standard', true, 0.59, 0.79, 'free', true),
  ('gemini', 'gemini-2.5-flash', 'standard', true, 0.30, 2.50, 'free', true)
on conflict (provider, model) do nothing;
