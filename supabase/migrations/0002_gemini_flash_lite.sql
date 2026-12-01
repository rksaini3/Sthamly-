-- Gemini ka sasta text model (chat ke liye, budget mode aur fallback ke liye).
-- Model ID: gemini-2.5-flash-lite. Google ke pricing page par verify kiya: paid $0.10 input, $0.40 output per 1M tokens.
-- supports_hindi: Hindi/Hinglish par ek baar test karke pakka karein.

-- ON CONFLICT ke liye unique index chahiye. Pehle se ho to kuch nahi tootega.
create unique index if not exists model_registry_provider_model_key
  on sthamly_v3.model_registry (provider, model);

insert into sthamly_v3.model_registry
  (id, provider, model, tier, supports_hindi, price_in_usd_per_mtok, price_out_usd_per_mtok, min_plan, enabled)
values
  (gen_random_uuid()::text, 'gemini', 'gemini-2.5-flash-lite', 'cheap', true, 0.10, 0.40, 'free', true)
on conflict (provider, model) do update
  set enabled = true,
      min_plan = excluded.min_plan,
      supports_hindi = excluded.supports_hindi;
