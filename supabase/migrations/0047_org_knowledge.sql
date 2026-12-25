-- Team ki Knowledge Files: owner/admin fileen upload karte hain, server unhe chunks mein todta hai.
-- Milan Postgres full-text search (simple config) + pg_trgm se. Embedding column abhi khaali (nullable) hai, baad mein (pgvector) ke liye.
-- Sirf worker (service_role) likhta/padhta hai; RLS on.

create extension if not exists pg_trgm;

create table if not exists sthamly_v3.org_knowledge_files (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references sthamly_v3.organizations(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 200),
  char_count int not null check (char_count >= 0),
  chunk_count int not null check (chunk_count >= 0),
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists org_knowledge_files_org_idx on sthamly_v3.org_knowledge_files (org_id);

create table if not exists sthamly_v3.org_knowledge_chunks (
  id uuid primary key default gen_random_uuid(),
  file_id uuid not null references sthamly_v3.org_knowledge_files(id) on delete cascade,
  org_id uuid not null references sthamly_v3.organizations(id) on delete cascade,
  chunk_index int not null check (chunk_index >= 0),
  content text not null check (char_length(content) between 1 and 4000),
  tsv tsvector generated always as (to_tsvector('simple', content)) stored,
  embedding real[],
  created_at timestamptz not null default now()
);

create index if not exists org_knowledge_chunks_org_idx on sthamly_v3.org_knowledge_chunks (org_id);
create index if not exists org_knowledge_chunks_file_idx on sthamly_v3.org_knowledge_chunks (file_id);
create index if not exists org_knowledge_chunks_tsv_idx on sthamly_v3.org_knowledge_chunks using gin (tsv);
create index if not exists org_knowledge_chunks_trgm_idx on sthamly_v3.org_knowledge_chunks using gin (content gin_trgm_ops);

-- Sawal se milte hisse. Full-text match ya trigram se milta-julta (Hinglish ke aadhe shabd ke liye) dono chalte hain.
create or replace function sthamly_v3.search_org_knowledge(p_org uuid, p_query text, p_limit int default 4)
returns table (file_name text, content text, score real)
language sql
stable
set search_path = sthamly_v3, public
as $$
  select f.name as file_name,
         c.content,
         (ts_rank(c.tsv, websearch_to_tsquery('simple', p_query))
          + word_similarity(p_query, c.content))::real as score
  from sthamly_v3.org_knowledge_chunks c
  join sthamly_v3.org_knowledge_files f on f.id = c.file_id
  where c.org_id = p_org
    and (c.tsv @@ websearch_to_tsquery('simple', p_query)
         or word_similarity(p_query, c.content) > 0.35)
  order by score desc
  limit greatest(1, least(p_limit, 8));
$$;

alter table sthamly_v3.org_knowledge_files enable row level security;
alter table sthamly_v3.org_knowledge_chunks enable row level security;

grant select, insert, update, delete on sthamly_v3.org_knowledge_files to service_role;
grant select, insert, update, delete on sthamly_v3.org_knowledge_chunks to service_role;

revoke execute on function sthamly_v3.search_org_knowledge(uuid, text, int) from public, anon, authenticated;
grant execute on function sthamly_v3.search_org_knowledge(uuid, text, int) to service_role;
