-- Sthamly: room mein dost ka agent (guest seat). Malik dost ka share link daal kar uska agent room mein
-- jod sakta hai, bina dost ke link ke zariye join kiye. Guest row ka user_id malik ka hi hota hai,
-- isliye ek malik ki ek se zyada seat ho sakti hain: unique sirf apni (guest=false) seat par.

alter table sthamly_v3.agent_room_members add column if not exists guest boolean not null default false;

alter table sthamly_v3.agent_room_members drop constraint if exists agent_room_members_room_id_user_id_key;

create unique index if not exists agent_room_members_own_seat
  on sthamly_v3.agent_room_members (room_id, user_id)
  where guest = false;
