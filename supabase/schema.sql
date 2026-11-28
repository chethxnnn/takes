-- Takes: run this once in Supabase > SQL Editor > New query > Run.
-- Free tier is plenty: one small table, one storage bucket.

-- 1. Content. One row per CMS section (profile, chapters, experience, copy, ...).
create table if not exists public.sections (
  key text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- 2. Who may edit. Add your own email after you create your user (step 5).
create table if not exists public.admins (
  email text primary key
);

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.admins where lower(email) = lower(auth.jwt() ->> 'email'));
$$;
grant execute on function public.is_admin() to anon, authenticated;

alter table public.sections enable row level security;
alter table public.admins   enable row level security;

drop policy if exists "sections are public" on public.sections;
create policy "sections are public" on public.sections for select using (true);

drop policy if exists "admins write sections" on public.sections;
create policy "admins write sections" on public.sections for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
-- admins table: no policies on purpose, so nobody can read or change it from the browser.

-- 3. Uploads (photos, screenshots, voice-over MP3s). Public to read, admins to write.
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do update set public = true;

drop policy if exists "media public read" on storage.objects;
create policy "media public read" on storage.objects for select using (bucket_id = 'media');

drop policy if exists "media admin insert" on storage.objects;
create policy "media admin insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and public.is_admin());

drop policy if exists "media admin update" on storage.objects;
create policy "media admin update" on storage.objects for update to authenticated
  using (bucket_id = 'media' and public.is_admin());

drop policy if exists "media admin delete" on storage.objects;
create policy "media admin delete" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and public.is_admin());

-- 4. Live numbers cache, written by the Vercel /api/stats function (service role only).
create table if not exists public.stats_cache (
  id int primary key default 1,
  data jsonb not null,
  fetched_at timestamptz not null default now()
);
alter table public.stats_cache enable row level security;

-- 5. After creating your user in Authentication > Users > Add user (tick "Auto confirm"):
--    insert into public.admins (email) values ('you@example.com');
-- Then in Authentication > Sign In / Providers, turn OFF "Allow new users to sign up".
