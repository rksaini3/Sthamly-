-- Sthamly: user ki sari chats ke messages mein shabd khojna (server side, sab pages par).
-- Worker (service role) GET /api/chat/history?q= se ise chalata hai. Har row user_id se filter hoti hai.
-- conversations par messages ka foreign key nahi hai, isliye join yahan manually hai.
-- SECURITY INVOKER: function caller ke rights par chalta hai; sirf service_role ko execute milta hai.

create or replace function sthamly_v3.search_user_messages(
  p_user uuid,
  p_term text,
  p_limit int default 30
)
returns table (
  conversation_id uuid,
  conversation_title text,
  conversation_updated_at timestamptz,
  message_id uuid,
  role text,
  content text,
  created_at timestamptz
)
language sql
stable
security invoker
set search_path = sthamly_v3, public, pg_temp
as $$
  select m.conversation_id,
         c.title,
         c.updated_at,
         m.id,
         m.role,
         m.content,
         m.created_at
  from sthamly_v3.messages m
  join sthamly_v3.conversations c on c.id = m.conversation_id
  where c.user_id = p_user
    and m.role in ('user', 'assistant')
    and m.content ilike '%' || replace(replace(replace(p_term, '\', '\\'), '%', '\%'), '_', '\_') || '%'
  order by c.updated_at desc, m.created_at desc
  limit greatest(1, least(p_limit, 100));
$$;

revoke all on function sthamly_v3.search_user_messages(uuid, text, int) from public, anon, authenticated;
grant execute on function sthamly_v3.search_user_messages(uuid, text, int) to service_role;
