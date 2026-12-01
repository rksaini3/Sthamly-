-- Subscription ka billing cycle: monthly (default, purane rows) ya yearly.
-- Sālana plan par mahine ke credits cron se milte hain (worker yearly-credits.ts), isliye ye column zaroori hai.
-- Additive hai: purani rows default 'monthly' lete hain. Dobara chalane par bhi safe.

alter table sthamly_v3.subscriptions
  add column if not exists billing_cycle text not null default 'monthly'
  check (billing_cycle in ('monthly', 'yearly'));
