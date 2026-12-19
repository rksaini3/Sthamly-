-- Custom agent ko kaun se connected apps (Composio toolkit slugs) use karne do.
-- Khaali array = koi app nahi. Purane agent ke liye bhi khaali: pehle wali pahunch nahi milti.
alter table sthamly_v3.custom_agents
  add column if not exists apps jsonb not null default '[]'::jsonb;
