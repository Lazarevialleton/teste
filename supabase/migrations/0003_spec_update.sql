-- Adaptation au cahier des charges complet (inscription pseudo+email+mdp, profils publics,
-- préférences de likes/commentaires, modération et journal de sécurité).

alter table public.profiles
  add column if not exists show_likes_count boolean not null default true,
  add column if not exists comments_enabled boolean not null default true,
  add column if not exists comment_replies_enabled boolean not null default false,
  add column if not exists email_pending text,
  add column if not exists updated_at timestamptz not null default now();

alter table public.memories
  add column if not exists show_likes_count boolean not null default true;

create table if not exists public.security_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  event_type text not null,
  details jsonb not null default '{}'::jsonb,
  ip inet,
  created_at timestamptz not null default now()
);
alter table public.security_events enable row level security;
drop policy if exists "security_events_insert" on public.security_events;
create policy "security_events_insert" on public.security_events
for insert to authenticated with check (true);
drop policy if exists "security_events_self" on public.security_events;
create policy "security_events_self" on public.security_events
for select to authenticated using (user_id = auth.uid());

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  wanted text;
  base text;
  candidate text;
  avatar text;
begin
  wanted := lower(trim(coalesce(new.raw_user_meta_data ->> 'username', '')));
  avatar := nullif(trim(coalesce(new.raw_user_meta_data ->> 'avatar_url', '')), '');
  if wanted ~ '^[a-z0-9_]{3,24}$' then
    if exists (select 1 from public.profiles where username = wanted) then
      raise exception 'Pseudo déjà utilisé.';
    end if;
    candidate := wanted;
  else
    base := coalesce(regexp_replace(lower(split_part(new.email, '@', 1)), '[^a-z0-9_]', '_', 'g'), 'user');
    if length(base) < 3 then base := 'user_' || substr(new.id::text, 1, 6); end if;
    base := substr(base, 1, 20);
    candidate := base;
    while exists (select 1 from public.profiles where username = candidate) loop
      candidate := substr(base, 1, 16) || '_' || substr(md5(random()::text), 1, 4);
    end loop;
  end if;
  insert into public.profiles (id, username, display_name, avatar_url)
  values (new.id, candidate, coalesce(nullif(new.raw_user_meta_data ->> 'display_name', ''), candidate), avatar);
  return new;
end;
$$;

create or replace function public.email_for_username(p_username text)
returns text
language plpgsql
security definer set search_path = public, auth
as $$
declare
  v_email text;
begin
  select u.email into v_email
  from public.profiles p
  join auth.users u on u.id = p.id
  where lower(p.username) = lower(trim(p_username));
  return v_email;
end;
$$;
revoke all on function public.email_for_username(text) from public, anon;
grant execute on function public.email_for_username(text) to anon, authenticated;

create or replace function public.request_password_reset(p_email text, p_username text)
returns boolean
language plpgsql
security definer set search_path = public, auth
as $$
declare
  v_id uuid;
begin
  select p.id into v_id
  from public.profiles p
  join auth.users u on u.id = p.id
  where lower(p.username) = lower(trim(p_username))
    and lower(u.email) = lower(trim(p_email));
  if v_id is null then return false; end if;
  insert into public.security_events(user_id,event_type,details)
  values (v_id,'password_reset_requested',jsonb_build_object('username', lower(trim(p_username))));
  return true;
end;
$$;
revoke all on function public.request_password_reset(text,text) from public, anon;
grant execute on function public.request_password_reset(text,text) to anon, authenticated;

create or replace function public.search_profiles(q text)
returns table (id uuid, username text, display_name text, avatar_url text, bio text)
language sql stable security definer set search_path = public
as $$
  select p.id, p.username, p.display_name, p.avatar_url, p.bio
  from public.profiles p
  where auth.uid() is not null
    and p.id <> auth.uid()
    and (p.username ilike '%' || trim(q) || '%' or coalesce(p.display_name,'') ilike '%' || trim(q) || '%')
  order by p.username
  limit 20;
$$;

drop trigger if exists profiles_username_guard on public.profiles;
create trigger profiles_username_guard
before update on public.profiles
for each row execute procedure public.enforce_username_change_rules();

alter table public.reports
  add column if not exists reviewed_by uuid references public.profiles(id) on delete set null,
  add column if not exists reviewed_at timestamptz,
  add column if not exists moderation_action text;

create table if not exists public.moderators (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.moderators enable row level security;
drop policy if exists "moderators_read" on public.moderators;
create policy "moderators_read" on public.moderators
for select to authenticated using (user_id = auth.uid());

create or replace function public.is_moderator()
returns boolean language sql stable security definer set search_path = public
as $$ select exists(select 1 from public.moderators where user_id = auth.uid()); $$;

drop policy if exists "reports_moderator_select" on public.reports;
create policy "reports_moderator_select" on public.reports
for select to authenticated using (reporter_id = auth.uid() or public.is_moderator());

drop policy if exists "reports_moderator_update" on public.reports;
create policy "reports_moderator_update" on public.reports
for update to authenticated using (public.is_moderator());

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;
drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles
for each row execute procedure public.touch_updated_at();

-- 11) Bucket public pour photos de profil (pas de données privées)
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

drop policy if exists "avatars_read" on storage.objects;
create policy "avatars_read" on storage.objects
for select using (bucket_id = 'avatars');

drop policy if exists "avatars_insert" on storage.objects;
create policy "avatars_insert" on storage.objects
for insert to authenticated
with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "avatars_update" on storage.objects;
create policy "avatars_update" on storage.objects
for update to authenticated
using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "avatars_delete" on storage.objects;
create policy "avatars_delete" on storage.objects
for delete to authenticated
using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
