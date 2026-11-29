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

-- An admin is an email on the list; once a verified authenticator exists for that
-- account, the session must also have passed it (aal2). Same as hardening.sql.
create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public, auth
as $$
  select exists (select 1 from public.admins where lower(email) = lower(auth.jwt() ->> 'email'))
     and (
       coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
       or not exists (select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.status = 'verified')
     );
$$;
grant execute on function public.is_admin() to anon, authenticated;

alter table public.sections enable row level security;
alter table public.admins   enable row level security;

-- Visitors never read this table directly: they read public_sections (below), a
-- cleaned copy without hidden items or the profile email. Admins read it all.
drop policy if exists "sections are public" on public.sections;
drop policy if exists "admins read sections" on public.sections;
create policy "admins read sections" on public.sections for select to authenticated using (public.is_admin());
revoke select on public.sections from anon;

create or replace function public.takes_clean(k text, d jsonb) returns jsonb
language sql immutable as $$
  select case
    when jsonb_typeof(d) = 'array' then coalesce(
      (select jsonb_agg(e order by i) from jsonb_array_elements(d) with ordinality as t(e, i)
        where not (jsonb_typeof(e) = 'object' and coalesce(e->>'visible', 'true') = 'false')), '[]'::jsonb)
    when k = 'profile' and jsonb_typeof(d) = 'object' then d - 'email' - 'phone' - 'privateNotes'
    else d
  end
$$;
create or replace view public.public_sections with (security_invoker = false) as
  select key, public.takes_clean(key, data) as data, updated_at
  from public.sections
  where key not like '\_%';
grant select on public.public_sections to anon, authenticated;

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
