-- Comment likes for GPGraff

create table if not exists public.comment_likes (
  comment_id uuid not null references public.comments(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);

create index if not exists comment_likes_comment_idx on public.comment_likes(comment_id);

alter table public.comment_likes enable row level security;

drop policy if exists "comment_likes_select" on public.comment_likes;
create policy "comment_likes_select" on public.comment_likes
for select to authenticated
using (public.can_access_memory((select memory_id from public.comments where id = comment_id)));

drop policy if exists "comment_likes_insert" on public.comment_likes;
create policy "comment_likes_insert" on public.comment_likes
for insert to authenticated
with check (user_id = auth.uid() and public.can_access_memory((select memory_id from public.comments where id = comment_id)));

drop policy if exists "comment_likes_delete" on public.comment_likes;
create policy "comment_likes_delete" on public.comment_likes
for delete to authenticated
using (user_id = auth.uid());

grant usage on schema public to anon, authenticated;
grant select, insert, delete on public.comment_likes to authenticated;