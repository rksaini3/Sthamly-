-- DPDP: user ki sahmati (consent) ka record. Har version par ek baar; naya version aaye to dobara maangi jaati hai.
alter table sthamly_v3.profiles add column if not exists consent_version text;
alter table sthamly_v3.profiles add column if not exists consent_at timestamptz;
