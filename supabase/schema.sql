-- Digital Diary ("Paper & Ink") — Supabase Schema & RLS Policies
-- Run this SQL in your Supabase Dashboard -> SQL Editor.

create extension if not exists pgcrypto;

-- 1. Mood enum / check constraint values:
--    'Calm', 'Grateful', 'Reflective', 'Energized', 'Heavy'

create table if not exists public.entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default '',
  content jsonb not null default '{"type":"doc","content":[{"type":"paragraph"}]}'::jsonb,
  plain_text text not null default '',
  mood text null check (
    mood is null or mood in ('Calm', 'Grateful', 'Reflective', 'Energized', 'Heavy')
  ),
  deleted_at timestamptz null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

comment on table public.entries is 'Personal digital diary entries owned by authenticated Supabase users.';
comment on column public.entries.content is 'Tiptap ProseMirror JSON document.';
comment on column public.entries.plain_text is 'Plain text extraction used for client/server search and 1-line previews.';
comment on column public.entries.deleted_at is 'Soft-delete timestamp; null indicates an active entry.';

-- 2. Indexes for chronological listing & active entry queries
create index if not exists entries_user_active_created_idx
  on public.entries (user_id, created_at desc)
  where deleted_at is null;

create index if not exists entries_user_active_updated_idx
  on public.entries (user_id, updated_at desc)
  where deleted_at is null;

-- 3. Automatic updated_at trigger
create or replace function public.handle_entries_updated_at()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

drop trigger if exists set_entries_updated_at on public.entries;
create trigger set_entries_updated_at
  before update on public.entries
  for each row
  execute function public.handle_entries_updated_at();

-- 4. Row Level Security (RLS)
alter table public.entries enable row level security;

drop policy if exists "Users can view their own entries" on public.entries;
create policy "Users can view their own entries"
  on public.entries
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can create their own entries" on public.entries;
create policy "Users can create their own entries"
  on public.entries
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own entries" on public.entries;
create policy "Users can update their own entries"
  on public.entries
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own entries" on public.entries;
create policy "Users can delete their own entries"
  on public.entries
  for delete
  to authenticated
  using (auth.uid() = user_id);
