-- Gift code: worker (service_role) ko redeem_gift chalane aur gift tables padhne/likhne ki permission.
-- Ye grant production par pehle hi laga diya gaya hai; ye file uska record hai.
grant select, update on sthamly_v3.gift_codes to service_role;
grant select, insert on sthamly_v3.gift_redemptions to service_role;
grant execute on function sthamly_v3.redeem_gift(text, uuid) to service_role;
