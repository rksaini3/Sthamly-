-- Worker service_role ko custom_agents par grant. Bina grant ke PostgREST insert/select
-- "permission denied" deta tha, jo generic 500 ban jaata tha.
grant select, insert, update, delete on sthamly_v3.custom_agents to service_role;
