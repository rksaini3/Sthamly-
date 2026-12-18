-- Har sadasya ki mahine ki ₹ seema. Null = koi seema nahi. Owner/admin set karte hain.
alter table sthamly_v3.org_members
  add column if not exists monthly_cap_inr numeric(10, 2) check (monthly_cap_inr is null or monthly_cap_inr >= 0);
