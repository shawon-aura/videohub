-- Run in Supabase SQL Editor. Enable RLS on every user-facing table.
create extension if not exists pgcrypto;

create type public.app_role as enum ('user', 'moderator', 'admin');
create type public.content_status as enum ('pending', 'published', 'rejected', 'removed');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  display_name text not null default '',
  avatar_url text,
  role public.app_role not null default 'user',
  created_at timestamptz not null default now()
);

create table public.videos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 140),
  description text not null default '',
  category text not null default 'Other',
  storage_key text not null,
  thumbnail_key text,
  duration_seconds integer,
  status public.content_status not null default 'pending',
  views bigint not null default 0,
  created_at timestamptz not null default now(),
  published_at timestamptz
);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 5000),
  image_key text,
  status public.content_status not null default 'pending',
  created_at timestamptz not null default now()
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  video_id uuid references public.videos(id) on delete cascade,
  post_id uuid references public.posts(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now(),
  check ((video_id is not null)::int + (post_id is not null)::int = 1)
);

create table public.likes (
  user_id uuid not null references auth.users(id) on delete cascade,
  video_id uuid references public.videos(id) on delete cascade,
  post_id uuid references public.posts(id) on delete cascade,
  created_at timestamptz not null default now(),
  check ((video_id is not null)::int + (post_id is not null)::int = 1),
  unique (user_id, video_id),
  unique (user_id, post_id)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references auth.users(id) on delete set null,
  video_id uuid references public.videos(id) on delete cascade,
  post_id uuid references public.posts(id) on delete cascade,
  reason text not null,
  details text,
  status text not null default 'open' check (status in ('open','reviewing','resolved','dismissed')),
  created_at timestamptz not null default now(),
  check ((video_id is not null)::int + (post_id is not null)::int = 1)
);

-- Profiles: users can read public profile fields and update only their own non-role fields.
alter table public.profiles enable row level security;
create policy "profiles are readable" on public.profiles for select using (true);
create policy "users create own profile" on public.profiles for insert with check (auth.uid() = id and role = 'user');
create policy "users update own profile" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id and role = (select p.role from public.profiles p where p.id = auth.uid()));

alter table public.videos enable row level security;
create policy "published videos are public" on public.videos for select using (status = 'published' or user_id = auth.uid());
create policy "signed-in users submit videos" on public.videos for insert to authenticated with check (auth.uid() = user_id and status = 'pending');
create policy "owners edit pending videos" on public.videos for update to authenticated using (auth.uid() = user_id and status = 'pending') with check (auth.uid() = user_id and status = 'pending');

alter table public.posts enable row level security;
create policy "published posts are public" on public.posts for select using (status = 'published' or user_id = auth.uid());
create policy "signed-in users submit posts" on public.posts for insert to authenticated with check (auth.uid() = user_id and status = 'pending');

alter table public.comments enable row level security;
create policy "comments are readable" on public.comments for select using (true);
create policy "signed-in users add comments" on public.comments for insert to authenticated with check (auth.uid() = user_id);

alter table public.likes enable row level security;
create policy "likes are readable" on public.likes for select using (true);
create policy "users manage own likes" on public.likes for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

alter table public.reports enable row level security;
create policy "users submit reports" on public.reports for insert to authenticated with check (auth.uid() = reporter_id);
-- Admin moderation policies should be added through carefully tested security-definer functions
-- or server routes using the service role key. Never expose the service role key in client code.

-- Create private storage buckets named "videos" and "thumbnails" in the Supabase dashboard.
-- Prefer signed upload URLs generated by a trusted server route after checking auth, file size,
-- MIME type, quota, and user status. Do not make the video bucket public by default.
