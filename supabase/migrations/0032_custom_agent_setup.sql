-- Sthamly: कस्टम एजेंट का सेटअप (टूल, भाषा, starter prompts). पुराने एजेंट के लिए डिफ़ॉल्ट.
alter table sthamly_v3.custom_agents
  add column if not exists tools jsonb not null default '{"web_search": false, "citations": false, "style_check": false, "code_format": false}'::jsonb,
  add column if not exists language text not null default 'hi' check (language in ('hi', 'hinglish', 'en')),
  add column if not exists starters jsonb not null default '[]'::jsonb;
