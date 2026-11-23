-- Sthamly: worker ke outputs ke liye 'outputs' bucket ko poora karna (image, slides, website, document).
-- Worker (worker/src/storage.ts) 'outputs' bucket mein yeh types upload karta hai:
--   image/png, image/jpeg, image/webp (tasveer), text/html (slides, website), text/markdown (document).
-- Pehle ki list mein sirf png aur mp4 thi, isliye upload fail hota tha aur tasveer user tak nahi pahunchti thi.
-- Ye migration idempotent hai: bina bucket ke bhi banata hai, aur baar-baar chalane par koi nuksan nahi.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'outputs',
  'outputs',
  false,
  16777216,
  array[
    'image/png',
    'image/jpeg',
    'image/webp',
    'video/mp4',
    'text/html',
    'text/markdown',
    'application/pdf'
  ]
)
on conflict (id) do update
set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
