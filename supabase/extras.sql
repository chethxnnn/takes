-- Takes: visitor features. Run once in the Supabase SQL editor (safe to run again).
-- Visitors can only INSERT. Only signed-in admins can read the capsules.
-- Reactions are readable only as totals, through the reaction_heat view.

create table if not exists public.capsules (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  opens_at date not null,
  name text check (char_length(name) <= 60),
  company text check (char_length(company) <= 40),
  note text not null check (char_length(note) between 1 and 1200)
);
alter table public.capsules enable row level security;
drop policy if exists "anyone can seal a capsule" on public.capsules;
create policy "anyone can seal a capsule" on public.capsules for insert to anon, authenticated
  with check (opens_at > current_date and opens_at < current_date + interval '6 years');
drop policy if exists "admins read capsules" on public.capsules;
create policy "admins read capsules" on public.capsules for select to authenticated using (public.is_admin());

create table if not exists public.reactions (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  scene text not null check (char_length(scene) <= 60),
  slot int not null check (slot between 0 and 600),
  emoji text not null check (char_length(emoji) <= 8)
);
alter table public.reactions enable row level security;
drop policy if exists "anyone can react" on public.reactions;
create policy "anyone can react" on public.reactions for insert to anon, authenticated with check (true);

-- Totals only: nobody can read individual rows.
create or replace view public.reaction_heat with (security_invoker = false) as
  select scene, slot, count(*)::int as n from public.reactions group by scene, slot;
grant select on public.reaction_heat to anon, authenticated;
