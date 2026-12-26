-- Agent ke analytics aur live link ki pahunch.
-- conversations.agent_id: kis agent se chat hui (naya column, purani chats ke liye null).
-- agent_shares.access: live link ki pahunch. public (sab jo link khole), password (pehle password), private (naye log nahi jud sakte).
-- agent_shares.password_hash: password ka hash (plain text kabhi nahi). Sirf worker padhta hai.

alter table sthamly_v3.conversations
  add column if not exists agent_id uuid references sthamly_v3.custom_agents(id) on delete set null;

create index if not exists conversations_agent_idx
  on sthamly_v3.conversations (agent_id, created_at desc)
  where agent_id is not null;

alter table sthamly_v3.agent_shares
  add column if not exists access text not null default 'public'
  check (access in ('public', 'password', 'private'));

alter table sthamly_v3.agent_shares
  add column if not exists password_hash text;
