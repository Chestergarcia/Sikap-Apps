-- SIKAP Phase 1 migration.
-- Run after supabase/schema.sql in the Supabase SQL Editor.
-- This migration is intentionally additive: it preserves the existing tables.

alter table public.profiles
  add column if not exists username text,
  add column if not exists bio text not null default '',
  add column if not exists interests text[] not null default '{}';

create unique index if not exists profiles_username_key
  on public.profiles (lower(username))
  where username is not null;

alter table public.posts
  add column if not exists attachment_url text,
  add column if not exists attachment_type text check (attachment_type in ('image', 'video')),
  add column if not exists tags text[] not null default '{}';

create table if not exists public.post_likes (
  post_id uuid not null references public.posts(id) on delete cascade,
  member_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (post_id, member_id)
);

create table if not exists public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.saved_posts (
  post_id uuid not null references public.posts(id) on delete cascade,
  member_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (post_id, member_id)
);

create table if not exists public.user_roles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  role text not null check (role in ('admin', 'moderator', 'member')) default 'member',
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists post_comments_post_created_idx
  on public.post_comments(post_id, created_at asc);
create index if not exists posts_author_created_idx
  on public.posts(author_id, created_at desc);

alter table public.post_likes enable row level security;
alter table public.post_comments enable row level security;
alter table public.saved_posts enable row level security;
alter table public.user_roles enable row level security;

drop policy if exists "Members can view likes on visible posts" on public.post_likes;
create policy "Members can view likes on visible posts" on public.post_likes
  for select to authenticated using (
    exists (select 1 from public.posts p where p.id = post_id and (p.status = 'approved' or p.author_id = auth.uid()))
  );

drop policy if exists "Members can manage their own likes" on public.post_likes;
create policy "Members can manage their own likes" on public.post_likes
  for all to authenticated using (member_id = auth.uid()) with check (member_id = auth.uid());

drop policy if exists "Members can view comments on visible posts" on public.post_comments;
create policy "Members can view comments on visible posts" on public.post_comments
  for select to authenticated using (
    exists (select 1 from public.posts p where p.id = post_id and (p.status = 'approved' or p.author_id = auth.uid()))
  );

drop policy if exists "Members can create their own comments" on public.post_comments;
create policy "Members can create their own comments" on public.post_comments
  for insert to authenticated with check (author_id = auth.uid());

drop policy if exists "Members can edit their own comments" on public.post_comments;
create policy "Members can edit their own comments" on public.post_comments
  for update to authenticated using (author_id = auth.uid()) with check (author_id = auth.uid());

drop policy if exists "Members can delete their own comments" on public.post_comments;
create policy "Members can delete their own comments" on public.post_comments
  for delete to authenticated using (author_id = auth.uid());

drop policy if exists "Members can manage their saved posts" on public.saved_posts;
create policy "Members can manage their saved posts" on public.saved_posts
  for all to authenticated using (member_id = auth.uid()) with check (member_id = auth.uid());

drop policy if exists "Members can view their role" on public.user_roles;
create policy "Members can view their role" on public.user_roles
  for select to authenticated using (user_id = auth.uid());

create or replace function public.is_admin_or_moderator()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = auth.uid() and role in ('admin', 'moderator')
  );
$$;

grant execute on function public.is_admin_or_moderator() to authenticated;

drop policy if exists "Moderators can view all posts" on public.posts;
create policy "Moderators can view all posts" on public.posts
  for select to authenticated using (public.is_admin_or_moderator());

drop policy if exists "Moderators can review posts" on public.posts;
create policy "Moderators can review posts" on public.posts
  for update to authenticated using (public.is_admin_or_moderator())
  with check (public.is_admin_or_moderator());

drop policy if exists "Moderators can view reports" on public.post_reports;
create policy "Moderators can view reports" on public.post_reports
  for select to authenticated using (public.is_admin_or_moderator());

drop policy if exists "Moderators can create reviews" on public.moderation_reviews;
create policy "Moderators can create reviews" on public.moderation_reviews
  for insert to authenticated with check (public.is_admin_or_moderator() and moderator_id = auth.uid());

drop policy if exists "Members can create reports" on public.post_reports;
create policy "Members can create reports" on public.post_reports
  for insert to authenticated with check (reporter_id = auth.uid());

drop policy if exists "Members can manage their own posts" on public.posts;
create policy "Members can manage their own posts" on public.posts
  for update to authenticated using (author_id = auth.uid()) with check (author_id = auth.uid());
create policy "Members can delete their own posts" on public.posts
  for delete to authenticated using (author_id = auth.uid());

drop policy if exists "Members can update their own profile" on public.profiles;
create policy "Members can update their own profile" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Points are changed only through this server-owned function, never by a client insert.
create or replace function public.issue_reward(
  target_member_id uuid,
  target_post_id uuid,
  reward_points integer,
  reward_note text default null
)
returns public.rewards_ledger
language plpgsql
security definer
set search_path = public
as $$
declare
  result public.rewards_ledger;
begin
  if not public.is_admin_or_moderator() then
    raise exception 'Only moderators can issue rewards';
  end if;
  if reward_points <= 0 then
    raise exception 'Reward points must be positive';
  end if;
  if not exists (select 1 from public.posts where id = target_post_id and status = 'approved' and author_id = target_member_id) then
    raise exception 'Only approved posts can receive rewards';
  end if;

  insert into public.rewards_ledger(member_id, post_id, points, status, note)
  values (target_member_id, target_post_id, reward_points, 'issued', reward_note)
  returning * into result;
  return result;
end;
$$;

revoke insert, update, delete on public.rewards_ledger from authenticated;
grant execute on function public.issue_reward(uuid, uuid, integer, text) to authenticated;

insert into storage.buckets (id, name, public)
values ('post-media', 'post-media', false)
on conflict (id) do nothing;

drop policy if exists "Members can upload their own post media" on storage.objects;
create policy "Members can upload their own post media" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'post-media' and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Members can view post media" on storage.objects;
create policy "Members can view post media" on storage.objects
  for select to authenticated using (bucket_id = 'post-media');

drop policy if exists "Members can delete their own post media" on storage.objects;
create policy "Members can delete their own post media" on storage.objects
  for delete to authenticated using (
    bucket_id = 'post-media' and owner_id = auth.uid()::text
  );
