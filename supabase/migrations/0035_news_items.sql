-- RSS khabron ka RAG store. Cron (worker/src/news/ingest.ts) har 30 min mein bharta hai.
-- Embedding Workers AI (@cf/baai/bge-m3, 1024 dim). Sirf service_role likhta/padhta hai.
create extension if not exists vector with schema extensions;

create table if not exists sthamly_v3.news_items (
  id uuid primary key default gen_random_uuid(),
  url_hash text not null unique,
  -- Headline ka normalized hash: ek hi ख़बर do sites se aaye to dobara embed/insert na ho.
  title_hash text not null,
  title text not null check (char_length(title) between 1 and 300),
  url text not null,
  source text,
  published_at timestamptz,
  fetched_at timestamptz not null default now(),
  embedding extensions.vector(1024)
);

create index if not exists news_items_title_hash_idx on sthamly_v3.news_items (title_hash);
create index if not exists news_items_published_idx on sthamly_v3.news_items (published_at desc);
create index if not exists news_items_embedding_idx
  on sthamly_v3.news_items using hnsw (embedding extensions.vector_cosine_ops);

alter table sthamly_v3.news_items enable row level security;

grant select, insert, update, delete on sthamly_v3.news_items to service_role;

-- Sabse milti-julti khabren. Sirf pichle 7 din (max_age_hours) ki khabren; umr ke hisaab se jurmana, nayi upar.
create or replace function sthamly_v3.match_news_items(
  query_embedding extensions.vector(1024),
  match_count int default 5,
  max_age_hours int default 168
)
returns table (title text, url text, source text, published_at timestamptz)
language sql
stable
set search_path = sthamly_v3, extensions, public
as $$
  select n.title, n.url, n.source, n.published_at
  from sthamly_v3.news_items n
  where n.embedding is not null
    and coalesce(n.published_at, n.fetched_at) >= now() - make_interval(hours => max_age_hours)
  -- Dूरी + उम्र ka jurmana (har din 0.02): nayi khabar upar, purani khabar niche.
  order by (n.embedding <=> query_embedding)
    + 0.02 * least(extract(epoch from (now() - coalesce(n.published_at, n.fetched_at))) / 86400, 30)
  limit least(greatest(match_count, 1), 10);
$$;

revoke all on function sthamly_v3.match_news_items(extensions.vector, int, int) from public;
grant execute on function sthamly_v3.match_news_items(extensions.vector, int, int) to service_role;
