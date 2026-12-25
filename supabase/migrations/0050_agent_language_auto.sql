-- Sthamly: agent ki bhasha mein "auto" (jawab sawal ki bhasha mein). Naye agent ka default bhi auto.
alter table sthamly_v3.custom_agents drop constraint if exists custom_agents_language_check;
alter table sthamly_v3.custom_agents
  add constraint custom_agents_language_check check (language in ('auto', 'hi', 'hinglish', 'en'));
alter table sthamly_v3.custom_agents alter column language set default 'auto';
