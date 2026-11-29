-- Takes: security hardening. Run once in Supabase > SQL Editor after schema.sql and
-- extras.sql (safe to run again). What it does:
--   1. Visitors read a cleaned copy of the content (public_sections): items you hide in
--      the admin and private fields (the profile email) are never sent to the browser.
--      The raw sections table becomes readable by admins only.
--   2. Admin access needs the second sign-in step once you turn it on in /admin.
--   3. Anonymous writes (reactions, time capsule, audience wall) are rate limited per
--      visitor and capped per day, so a script cannot flood them.
--   4. A small usage report for the admin.

-- 1. The public copy ------------------------------------------------------------------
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

drop policy if exists "sections are public" on public.sections;
drop policy if exists "admins read sections" on public.sections;
create policy "admins read sections" on public.sections for select to authenticated using (public.is_admin());
revoke select on public.sections from anon;

-- 2. Admin needs the second step once it is set up ------------------------------------
-- Before you add an authenticator in /admin, a password alone still works (so you are
-- never locked out). The moment a verified authenticator exists, every admin action
-- needs a session that passed it (aal2).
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

-- 3. Rate limits on anonymous writes --------------------------------------------------
create table if not exists public.write_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  tbl text not null,
  who text not null
);
create index if not exists write_log_lookup on public.write_log (tbl, who, at);
create index if not exists write_log_at on public.write_log (at);
alter table public.write_log enable row level security;
-- No policies: only the trigger below (security definer) touches it.
revoke all on public.write_log from anon, authenticated;

create table if not exists public.takes_secret (id int primary key default 1 check (id = 1), s text not null default md5(random()::text || clock_timestamp()::text));
insert into public.takes_secret (id) values (1) on conflict (id) do nothing;
alter table public.takes_secret enable row level security;
revoke all on public.takes_secret from anon, authenticated;

create or replace function public.takes_throttle() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  hdr json; ip text; v_who text; salt text; per_min int; per_day int; all_day int; n int;
begin
  -- Signed-in admins are never throttled.
  if public.is_admin() then return new; end if;
  begin hdr := current_setting('request.headers', true)::json; exception when others then hdr := null; end;
  ip := coalesce(split_part(hdr ->> 'x-forwarded-for', ',', 1), hdr ->> 'x-real-ip', 'unknown');
  -- Never store the address itself, only a hash with a secret salt that changes every day.
  select s into salt from public.takes_secret where id = 1;
  v_who := md5(btrim(ip) || ':' || current_date::text || ':' || coalesce(salt, 'takes'));
  if TG_TABLE_NAME = 'reactions' then per_min := 40; per_day := 600; all_day := 20000;
  elsif TG_TABLE_NAME = 'capsules' then per_min := 2; per_day := 5; all_day := 300;
  elsif TG_TABLE_NAME = 'audience' then per_min := 6; per_day := 40; all_day := 3000;
  else per_min := 10; per_day := 100; all_day := 1000; end if;

  select count(*) into n from public.write_log where tbl = TG_TABLE_NAME and who = v_who and at > now() - interval '1 minute';
  if n >= per_min then raise exception 'slow down' using errcode = 'P0429'; end if;
  select count(*) into n from public.write_log where tbl = TG_TABLE_NAME and who = v_who and at > now() - interval '1 day';
  if n >= per_day then raise exception 'daily limit reached' using errcode = 'P0429'; end if;
  select count(*) into n from public.write_log where tbl = TG_TABLE_NAME and at > now() - interval '1 day';
  if n >= all_day then raise exception 'site daily limit reached' using errcode = 'P0429'; end if;

  insert into public.write_log (tbl, who) values (TG_TABLE_NAME, v_who);
  -- Keep the log small: two days is all the limits ever look at.
  if random() < 0.02 then delete from public.write_log where at < now() - interval '2 days'; end if;
  return new;
end $$;

drop trigger if exists takes_throttle on public.reactions;
create trigger takes_throttle before insert on public.reactions for each row execute function public.takes_throttle();
drop trigger if exists takes_throttle on public.capsules;
create trigger takes_throttle before insert on public.capsules for each row execute function public.takes_throttle();
drop trigger if exists takes_throttle on public.audience;
create trigger takes_throttle before insert on public.audience for each row execute function public.takes_throttle();

-- 4. Usage report for the admin -------------------------------------------------------
create or replace function public.takes_usage() returns json
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  return json_build_object(
    'db_bytes', pg_database_size(current_database()),
    'reactions', (select count(*) from public.reactions),
    'capsules', (select count(*) from public.capsules),
    'audience', (select count(*) from public.audience),
    'writes_today', (select count(*) from public.write_log where at > now() - interval '1 day')
  );
end $$;
revoke execute on function public.takes_usage() from anon;
grant execute on function public.takes_usage() to authenticated;
