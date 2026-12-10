-- Expert verification (Phase 1): experts register karte hain, admin approve karta hai.
-- User ₹49 dekar AI jawab expert se check karwata hai. ₹35 expert wallet mein, ₹14 platform ka.
-- Sab tables par RLS on, aur koi policy nahi: sirf service role (Worker) padhta-likhta hai.

create table if not exists sthamly_v3.experts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 80),
  category text not null check (category in ('legal', 'finance', 'education', 'business')),
  experience_years smallint not null check (experience_years between 0 and 60),
  bio text not null default '' check (char_length(bio) <= 400),
  -- Payout ke liye UPI. Bank details abhi nahi; manual payout mein UPI kaafi hai.
  upi_id text not null check (char_length(upi_id) between 3 and 80),
  -- Certificate private bucket mein; sirf admin signed link se dekhta hai. Public URL kabhi nahi.
  certificate_path text null,
  is_approved boolean not null default false,
  is_active boolean not null default true,
  rating_sum integer not null default 0 check (rating_sum >= 0),
  rating_count integer not null default 0 check (rating_count >= 0),
  approved_at timestamptz null,
  created_at timestamptz not null default now()
);
create index if not exists experts_category_idx on sthamly_v3.experts (category) where is_approved and is_active;

create table if not exists sthamly_v3.verification_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  expert_id uuid not null references sthamly_v3.experts(id),
  question text not null check (char_length(question) between 1 and 2000),
  ai_answer text not null check (char_length(ai_answer) between 1 and 8000),
  amount_paise integer not null default 4900 check (amount_paise > 0),
  expert_share_paise integer not null default 3500 check (expert_share_paise >= 0),
  platform_fee_paise integer not null default 1400 check (platform_fee_paise >= 0),
  razorpay_order_id text null unique,
  razorpay_payment_id text null unique,
  -- awaiting_payment: order bana, paisa nahi aaya | pending: expert ke paas | answered: expert ne jawab diya
  -- refunded: 2 ghante mein jawab nahi, paisa wapas | cancelled: payment nahi hua
  status text not null default 'awaiting_payment'
    check (status in ('awaiting_payment', 'pending', 'answered', 'refunded', 'cancelled')),
  -- Expert ka faisla: sahi maana, ya sudhaar diya
  verdict text null check (verdict in ('correct', 'corrected')),
  expert_note text null check (expert_note is null or char_length(expert_note) <= 1000),
  deadline_at timestamptz not null,
  answered_at timestamptz null,
  user_rating smallint null check (user_rating is null or user_rating between 1 and 5),
  created_at timestamptz not null default now()
);
create index if not exists vt_expert_status_idx on sthamly_v3.verification_tickets (expert_id, status, deadline_at);
create index if not exists vt_user_idx on sthamly_v3.verification_tickets (user_id, created_at desc);

-- Wallet ki har entry: ticket ki kamai (+), payout (-), ya adjustment. Balance isi ka jod hai.
create table if not exists sthamly_v3.expert_wallet_entries (
  id uuid primary key default gen_random_uuid(),
  expert_id uuid not null references sthamly_v3.experts(id),
  ticket_id uuid null unique references sthamly_v3.verification_tickets(id),
  kind text not null check (kind in ('ticket_credit', 'payout', 'adjustment')),
  amount_paise integer not null check (amount_paise <> 0),
  created_at timestamptz not null default now()
);
create index if not exists wallet_expert_idx on sthamly_v3.expert_wallet_entries (expert_id, created_at desc);

create table if not exists sthamly_v3.expert_payouts (
  id uuid primary key default gen_random_uuid(),
  expert_id uuid not null references sthamly_v3.experts(id),
  amount_paise integer not null check (amount_paise >= 50000),
  upi_id text not null,
  status text not null default 'requested' check (status in ('requested', 'paid', 'rejected')),
  admin_note text null,
  requested_at timestamptz not null default now(),
  paid_at timestamptz null
);
create index if not exists payouts_expert_idx on sthamly_v3.expert_payouts (expert_id, requested_at desc);

alter table sthamly_v3.experts enable row level security;
alter table sthamly_v3.verification_tickets enable row level security;
alter table sthamly_v3.expert_wallet_entries enable row level security;
alter table sthamly_v3.expert_payouts enable row level security;

grant select, insert, update, delete on sthamly_v3.experts to service_role;
grant select, insert, update, delete on sthamly_v3.verification_tickets to service_role;
grant select, insert, update, delete on sthamly_v3.expert_wallet_entries to service_role;
grant select, insert, update, delete on sthamly_v3.expert_payouts to service_role;

-- Wallet ka balance: sirf entries ka jod, kabhi column mein nahi rakha.
create or replace function sthamly_v3.expert_wallet_balance(p_expert uuid)
returns integer
language sql
stable
security definer
set search_path = sthamly_v3, public
as $$
  select coalesce(sum(amount_paise), 0)::integer from sthamly_v3.expert_wallet_entries where expert_id = p_expert;
$$;

revoke execute on function sthamly_v3.expert_wallet_balance(uuid) from public, anon, authenticated;
