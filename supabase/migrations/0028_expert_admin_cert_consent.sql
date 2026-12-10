-- Expert verification: consent ka record, certificate ke liye private bucket.
alter table sthamly_v3.verification_tickets add column if not exists consent_at timestamptz;

-- Certificate private bucket: public nahi, sirf service role (worker) access karega.
insert into storage.buckets (id, name, public)
values ('expert-certs', 'expert-certs', false)
on conflict (id) do nothing;
