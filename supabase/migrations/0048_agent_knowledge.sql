-- Custom agent ki apni Knowledge Files (har agent ki alag). Upload user karta hai; chat mein sirf us agent ke sawal se milte hisse jaate hain.
-- Milan Postgres full-text (simple) + pg_trgm se, org wale 0047 jaisa. Sirf worker (service_role) likhta/padhta hai; RLS on.

create table if not exists sthamly_v3.agent_knowledge_files (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references sthamly_v3.custom_agents(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 200),
  char_count int not null check (char_count >= 0),
  chunk_count int not null check (chunk_count >= 0),
  created_at timestamptz not null default now()
);

create index if not exists agent_knowledge_files_agent_idx on sthamly_v3.agent_knowledge_files (agent_id);

create table if not exists sthamly_v3.agent_knowledge_chunks (
  id uuid primary key default gen_random_uuid(),
  file_id uuid not null references sthamly_v3.agent_knowledge_files(id) on delete cascade,
  agent_id uuid not null references sthamly_v3.custom_agents(id) on delete cascade,
  chunk_index int not null check (chunk_index >= 0),
  content text not null check (char_length(content) between 1 and 4000),
  tsv tsvector generated always as (to_tsvector('simple', content)) stored,
  embedding real[],
  created_at timestamptz not null default now()
);

create index if not exists agent_knowledge_chunks_agent_idx on sthamly_v3.agent_knowledge_chunks (agent_id);
create index if not exists agent_knowledge_chunks_file_idx on sthamly_v3.agent_knowledge_chunks (file_id);
create index if not exists agent_knowledge_chunks_tsv_idx on sthamly_v3.agent_knowledge_chunks using gin (tsv);
create index if not exists agent_knowledge_chunks_trgm_idx on sthamly_v3.agent_knowledge_chunks using gin (content gin_trgm_ops);

create or replace function sthamly_v3.search_agent_knowledge(p_agent uuid, p_query text, p_limit int default 4)
returns table (file_name text, content text, score real)
language sql
stable
set search_path = sthamly_v3, public
as $$
  select f.name as file_name,
         c.content,
         (ts_rank(c.tsv, websearch_to_tsquery('simple', p_query))
          + word_similarity(p_query, c.content))::real as score
  from sthamly_v3.agent_knowledge_chunks c
  join sthamly_v3.agent_knowledge_files f on f.id = c.file_id
  where c.agent_id = p_agent
    and (c.tsv @@ websearch_to_tsquery('simple', p_query)
         or word_similarity(p_query, c.content) > 0.35)
  order by score desc
  limit greatest(1, least(p_limit, 8));
$$;

alter table sthamly_v3.agent_knowledge_files enable row level security;
alter table sthamly_v3.agent_knowledge_chunks enable row level security;

grant select, insert, update, delete on sthamly_v3.agent_knowledge_files to service_role;
grant select, insert, update, delete on sthamly_v3.agent_knowledge_chunks to service_role;

revoke execute on function sthamly_v3.search_agent_knowledge(uuid, text, int) from public, anon, authenticated;
grant execute on function sthamly_v3.search_agent_knowledge(uuid, text, int) to service_role;
