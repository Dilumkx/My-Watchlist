-- Run this once in Supabase: SQL Editor > New query > paste > Run
create table if not exists public.watchlists (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.watchlists enable row level security;

create policy "read own list" on public.watchlists
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "insert own list" on public.watchlists
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "update own list" on public.watchlists
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "delete own list" on public.watchlists
  for delete to authenticated using ((select auth.uid()) = user_id);
