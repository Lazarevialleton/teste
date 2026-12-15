-- Souvenirs du Monde - schéma initial (sécurité/RLS prioritaire)
create extension if not exists pgcrypto;

-- =========================
-- PROFILES
-- =========================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  display_name text,
  avatar_url text,
  bio text,
  username_changed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint username_format check (username ~ '^[a-zA-Z0-9_]{3,24}$')
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  base text;
  candidate text;
begin
  base := coalesce(
    regexp_replace(lower(split_part(new.email, '@', 1)), '[^a-z0-9_]', '_', 'g'),
    'user'
  );
  if length(base) < 3 then base := 'user_' || substr(new.id::text, 1, 6); end if;
  base := substr(base, 1, 20);
  candidate := base;
  -- garantir l'unicité
  while exists (select 1 from public.profiles where username = candidate) loop
    candidate := substr(base, 1, 16) || '_' || substr(md5(random()::text), 1, 4);
  end loop;

  insert into public.profiles (id, username, display_name, avatar_url)
  values (
    new.id,
    candidate,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', candidate),
    new.raw_user_meta_data ->> 'avatar_url'
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- =========================
-- FRIENDSHIPS & GROUPS
-- =========================
create type public.friendship_status as enum ('pending', 'accepted', 'declined', 'blocked');

create table if not exists public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  addressee_id uuid not null references public.profiles(id) on delete cascade,
  status public.friendship_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint no_self_friend check (requester_id <> addressee_id),
  constraint unique_friend_pair unique (requester_id, addressee_id)
);

create table if not exists public.friend_groups (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  constraint group_name_len check (char_length(name) between 1 and 60)
);

create table if not exists public.friend_group_members (
  group_id uuid not null references public.friend_groups(id) on delete cascade,
  member_id uuid not null references public.profiles(id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (group_id, member_id)
);

-- =========================
-- MEMORIES
-- =========================
create type public.memory_visibility as enum ('public', 'private');

create table if not exists public.memories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text,
  memory_date date not null default current_date,
  latitude double precision not null,
  longitude double precision not null,
  visibility public.memory_visibility not null default 'private',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint title_len check (char_length(title) between 1 and 120),
  constraint lat_range check (latitude between -90 and 90),
  constraint lng_range check (longitude between -180 and 180)
);

create index if not exists memories_user_idx on public.memories(user_id);
create index if not exists memories_location_idx on public.memories(latitude, longitude);
create index if not exists memories_visibility_idx on public.memories(visibility);

create table if not exists public.memory_photos (
  id uuid primary key default gen_random_uuid(),
  memory_id uuid not null references public.memories(id) on delete cascade,
  storage_path text not null,
  position int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists memory_photos_memory_idx on public.memory_photos(memory_id);

-- partages ciblés (utilisateurs / groupes)
create table if not exists public.memory_shares (
  memory_id uuid not null references public.memories(id) on delete cascade,
  shared_with_user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (memory_id, shared_with_user_id)
);

create table if not exists public.memory_share_groups (
  memory_id uuid not null references public.memories(id) on delete cascade,
  group_id uuid not null references public.friend_groups(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (memory_id, group_id)
);

-- =========================
-- COMMENTS / LIKES / REPORTS
-- =========================
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  memory_id uuid not null references public.memories(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  parent_id uuid references public.comments(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint body_len check (char_length(body) between 1 and 2000)
);

create index if not exists comments_memory_idx on public.comments(memory_id);

create table if not exists public.likes (
  memory_id uuid not null references public.memories(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (memory_id, user_id)
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  memory_id uuid references public.memories(id) on delete cascade,
  comment_id uuid references public.comments(id) on delete cascade,
  reason text not null,
  status text not null default 'open',
  created_at timestamptz not null default now(),
  constraint report_target check (
    (memory_id is not null and comment_id is null) or
    (memory_id is null and comment_id is not null)
  )
);

-- =========================
-- HELPERS (SECURITY DEFINER)
-- =========================
create or replace function public.is_friend(a uuid, b uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.friendships f
    where f.status = 'accepted'
      and ((f.requester_id = a and f.addressee_id = b) or (f.requester_id = b and f.addressee_id = a))
  );
$$;

create or replace function public.can_access_memory(mid uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.memories m
    where m.id = mid
      and (
        m.user_id = auth.uid()
        or (m.visibility = 'public' and auth.uid() is not null)
        or exists (
          select 1 from public.memory_shares ms
          where ms.memory_id = m.id and ms.shared_with_user_id = auth.uid()
        )
        or exists (
          select 1 from public.memory_share_groups msg
          join public.friend_group_members gm on gm.group_id = msg.group_id
          where msg.memory_id = m.id and gm.member_id = auth.uid()
        )
      )
  );
$$;

-- Mise à jour updated_at
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

drop trigger if exists memories_touch on public.memories;
create trigger memories_touch before update on public.memories
for each row execute procedure public.touch_updated_at();
drop trigger if exists comments_touch on public.comments;
create trigger comments_touch before update on public.comments
for each row execute procedure public.touch_updated_at();
drop trigger if exists friendships_touch on public.friendships;
create trigger friendships_touch before update on public.friendships
for each row execute procedure public.touch_updated_at();

-- =========================
-- RLS
-- =========================
alter table public.profiles enable row level security;
alter table public.friendships enable row level security;
alter table public.friend_groups enable row level security;
alter table public.friend_group_members enable row level security;
alter table public.memories enable row level security;
alter table public.memory_photos enable row level security;
alter table public.memory_shares enable row level security;
alter table public.memory_share_groups enable row level security;
alter table public.comments enable row level security;
alter table public.likes enable row level security;
alter table public.reports enable row level security;

-- PROFILES: visible par soi-même ou par amis acceptés (pas d'énumération globale)
drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select" on public.profiles
for select to authenticated
using (id = auth.uid() or public.is_friend(id, auth.uid()));

drop policy if exists "profiles_insert" on public.profiles;
create policy "profiles_insert" on public.profiles
for insert to authenticated
with check (id = auth.uid());

drop policy if exists "profiles_update" on public.profiles;
create policy "profiles_update" on public.profiles
for update to authenticated
using (id = auth.uid()) with check (id = auth.uid());

-- FRIENDSHIPS
drop policy if exists "friendships_select" on public.friendships;
create policy "friendships_select" on public.friendships
for select to authenticated
using (requester_id = auth.uid() or addressee_id = auth.uid());

drop policy if exists "friendships_insert" on public.friendships;
create policy "friendships_insert" on public.friendships
for insert to authenticated
with check (requester_id = auth.uid() and requester_id <> addressee_id);

drop policy if exists "friendships_update" on public.friendships;
create policy "friendships_update" on public.friendships
for update to authenticated
using (requester_id = auth.uid() or addressee_id = auth.uid());

drop policy if exists "friendships_delete" on public.friendships;
create policy "friendships_delete" on public.friendships
for delete to authenticated
using (requester_id = auth.uid() or addressee_id = auth.uid());

-- GROUPS
drop policy if exists "groups_owner_all" on public.friend_groups;
create policy "groups_owner_all" on public.friend_groups
for all to authenticated
using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists "group_members_owner" on public.friend_group_members;
create policy "group_members_owner" on public.friend_group_members
for all to authenticated
using (exists (select 1 from public.friend_groups g where g.id = group_id and g.owner_id = auth.uid()))
with check (exists (select 1 from public.friend_groups g where g.id = group_id and g.owner_id = auth.uid()));

-- permettre au membre de voir les groupes où il est (pour l'accès mémoire)
drop policy if exists "group_members_self_select" on public.friend_group_members;
create policy "group_members_self_select" on public.friend_group_members
for select to authenticated
using (member_id = auth.uid());

-- MEMORIES: la règle critique. Aucun accès anonyme. Privé = auteur ou partage explicite.
drop policy if exists "memories_select" on public.memories;
create policy "memories_select" on public.memories
for select to authenticated
using (public.can_access_memory(id));

drop policy if exists "memories_insert" on public.memories;
create policy "memories_insert" on public.memories
for insert to authenticated
with check (user_id = auth.uid());

drop policy if exists "memories_update" on public.memories;
create policy "memories_update" on public.memories
for update to authenticated
using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "memories_delete" on public.memories;
create policy "memories_delete" on public.memories
for delete to authenticated
using (user_id = auth.uid());

-- PHOTOS: liées à un souvenir accessible / gérées par l'auteur
drop policy if exists "memory_photos_select" on public.memory_photos;
create policy "memory_photos_select" on public.memory_photos
for select to authenticated
using (public.can_access_memory(memory_id));

drop policy if exists "memory_photos_insert" on public.memory_photos;
create policy "memory_photos_insert" on public.memory_photos
for insert to authenticated
with check (exists (select 1 from public.memories m where m.id = memory_id and m.user_id = auth.uid()));

drop policy if exists "memory_photos_delete" on public.memory_photos;
create policy "memory_photos_delete" on public.memory_photos
for delete to authenticated
using (exists (select 1 from public.memories m where m.id = memory_id and m.user_id = auth.uid()));

-- SHARES: seul l'auteur du souvenir
drop policy if exists "memory_shares_owner" on public.memory_shares;
create policy "memory_shares_owner" on public.memory_shares
for all to authenticated
using (exists (select 1 from public.memories m where m.id = memory_id and m.user_id = auth.uid()))
with check (exists (select 1 from public.memories m where m.id = memory_id and m.user_id = auth.uid()));

drop policy if exists "memory_share_groups_owner" on public.memory_share_groups;
create policy "memory_share_groups_owner" on public.memory_share_groups
for all to authenticated
using (exists (select 1 from public.memories m where m.id = memory_id and m.user_id = auth.uid()))
with check (exists (select 1 from public.memories m where m.id = memory_id and m.user_id = auth.uid()));

-- COMMENTS: visibles/écrivables seulement si accès au souvenir; modif/suppression par auteur
drop policy if exists "comments_select" on public.comments;
create policy "comments_select" on public.comments
for select to authenticated
using (public.can_access_memory(memory_id));

drop policy if exists "comments_insert" on public.comments;
create policy "comments_insert" on public.comments
for insert to authenticated
with check (user_id = auth.uid() and public.can_access_memory(memory_id));

drop policy if exists "comments_update" on public.comments;
create policy "comments_update" on public.comments
for update to authenticated
using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "comments_delete" on public.comments;
create policy "comments_delete" on public.comments
for delete to authenticated
using (user_id = auth.uid());

-- LIKES
drop policy if exists "likes_select" on public.likes;
create policy "likes_select" on public.likes
for select to authenticated
using (public.can_access_memory(memory_id));

drop policy if exists "likes_insert" on public.likes;
create policy "likes_insert" on public.likes
for insert to authenticated
with check (user_id = auth.uid() and public.can_access_memory(memory_id));

drop policy if exists "likes_delete" on public.likes;
create policy "likes_delete" on public.likes
for delete to authenticated
using (user_id = auth.uid());

-- REPORTS
drop policy if exists "reports_insert" on public.reports;
create policy "reports_insert" on public.reports
for insert to authenticated
with check (reporter_id = auth.uid());

drop policy if exists "reports_select_own" on public.reports;
create policy "reports_select_own" on public.reports
for select to authenticated
using (reporter_id = auth.uid());

-- Storage bucket pour photos (privé)
insert into storage.buckets (id, name, public)
values ('memory-photos', 'memory-photos', false)
on conflict (id) do nothing;

-- Policies storage: chemin = {user_id}/{memory_id}/{filename}
drop policy if exists "memory_photos_read" on storage.objects;
create policy "memory_photos_read" on storage.objects
for select to authenticated
using (
  bucket_id = 'memory-photos'
  and public.can_access_memory((storage.foldername(name))[2]::uuid)
);

drop policy if exists "memory_photos_insert" on storage.objects;
create policy "memory_photos_insert" on storage.objects
for insert to authenticated
with check (
  bucket_id = 'memory-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
  and exists (
    select 1 from public.memories m
    where m.id = (storage.foldername(name))[2]::uuid and m.user_id = auth.uid()
  )
);

drop policy if exists "memory_photos_delete" on storage.objects;
create policy "memory_photos_delete" on storage.objects
for delete to authenticated
using (
  bucket_id = 'memory-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
);
