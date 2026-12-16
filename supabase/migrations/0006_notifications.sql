-- Notifications system for GPGraff
-- Types: friend_request, friend_accepted, new_memory, like, comment

create type public.notification_type as enum (
  'friend_request',
  'friend_accepted',
  'new_memory',
  'like',
  'comment'
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type public.notification_type not null,
  data jsonb not null default '{}'::jsonb,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_idx on public.notifications(user_id, created_at desc);
create index if not exists notifications_unread_idx on public.notifications(user_id, read) where read = false;

alter table public.notifications enable row level security;

drop policy if exists "notifications_select" on public.notifications;
create policy "notifications_select" on public.notifications
for select to authenticated
using (user_id = auth.uid());

drop policy if exists "notifications_update" on public.notifications;
create policy "notifications_update" on public.notifications
for update to authenticated
using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "notifications_delete" on public.notifications;
create policy "notifications_delete" on public.notifications
for delete to authenticated
using (user_id = auth.uid());

drop policy if exists "notifications_insert_system" on public.notifications;
create policy "notifications_insert_system" on public.notifications
for insert to authenticated
with check (true);

create or replace function public.notify_friend_request(p_requester_id uuid, p_addressee_id uuid)
returns void
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.notifications (user_id, type, data)
  select p_addressee_id, 'friend_request', jsonb_build_object(
    'requester_id', p_requester_id,
    'requester_username', (select username from public.profiles where id = p_requester_id)
  )
  where exists (select 1 from public.profiles where id = p_addressee_id);
end;
$$;

create or replace function public.notify_friend_accepted(p_requester_id uuid, p_addressee_id uuid)
returns void
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.notifications (user_id, type, data)
  select p_requester_id, 'friend_accepted', jsonb_build_object(
    'addressee_id', p_addressee_id,
    'addressee_username', (select username from public.profiles where id = p_addressee_id)
  )
  where exists (select 1 from public.profiles where id = p_requester_id);
end;
$$;

create or replace function public.notify_new_memory(p_author_id uuid, p_memory_id uuid, p_memory_title text)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  v_friend_ids uuid[];
begin
  select array_agg(f.requester_id) filter (where f.addressee_id = p_author_id)
    || array_agg(f.addressee_id) filter (where f.requester_id = p_author_id)
  into v_friend_ids
  from public.friendships f
  where f.status = 'accepted' and (f.requester_id = p_author_id or f.addressee_id = p_author_id);

  if v_friend_ids is not null and array_length(v_friend_ids, 1) > 0 then
    insert into public.notifications (user_id, type, data)
    select unnest(v_friend_ids), 'new_memory', jsonb_build_object(
      'author_id', p_author_id,
      'author_username', (select username from public.profiles where id = p_author_id),
      'memory_id', p_memory_id,
      'memory_title', p_memory_title
    );
  end if;
end;
$$;

create or replace function public.notify_like(p_liker_id uuid, p_memory_id uuid, p_owner_id uuid)
returns void
language plpgsql
security definer set search_path = public
as $$
begin
  if p_liker_id <> p_owner_id then
    insert into public.notifications (user_id, type, data)
    select p_owner_id, 'like', jsonb_build_object(
      'liker_id', p_liker_id,
      'liker_username', (select username from public.profiles where id = p_liker_id),
      'memory_id', p_memory_id
    )
    where exists (select 1 from public.profiles where id = p_owner_id);
  end if;
end;
$$;

create or replace function public.notify_comment(p_commenter_id uuid, p_memory_id uuid, p_owner_id uuid)
returns void
language plpgsql
security definer set search_path = public
as $$
begin
  if p_commenter_id <> p_owner_id then
    insert into public.notifications (user_id, type, data)
    select p_owner_id, 'comment', jsonb_build_object(
      'commenter_id', p_commenter_id,
      'commenter_username', (select username from public.profiles where id = p_commenter_id),
      'memory_id', p_memory_id
    )
    where exists (select 1 from public.profiles where id = p_owner_id);
  end if;
end;
$$;

drop trigger if exists trigger_notify_friend_request on public.friendships;
create trigger trigger_notify_friend_request
after insert on public.friendships
for each row
when (new.status = 'pending')
execute procedure public.notify_friend_request(new.requester_id, new.addressee_id);

drop trigger if exists trigger_notify_friend_accepted on public.friendships;
create trigger trigger_notify_friend_accepted
after update on public.friendships
for each row
when (old.status = 'pending' and new.status = 'accepted')
execute procedure public.notify_friend_accepted(new.requester_id, new.addressee_id);

drop trigger if exists trigger_notify_new_memory on public.memories;
create trigger trigger_notify_new_memory
after insert on public.memories
for each row
execute procedure public.notify_new_memory(new.user_id, new.id, new.title);

drop trigger if exists trigger_notify_like on public.likes;
create trigger trigger_notify_like
after insert on public.likes
for each row
execute procedure public.notify_like(new.user_id, new.memory_id, (select user_id from public.memories where id = new.memory_id));

drop trigger if exists trigger_notify_comment on public.comments;
create trigger trigger_notify_comment
after insert on public.comments
for each row
execute procedure public.notify_comment(new.user_id, new.memory_id, (select user_id from public.memories where id = new.memory_id));

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.notifications to authenticated;