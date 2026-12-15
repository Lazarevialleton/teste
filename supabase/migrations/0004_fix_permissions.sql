-- Correctif permissions (à exécuter sur le projet Supabase de PROD si "permission denied for table ...")
-- Idempotent.

grant usage on schema public to anon, authenticated;

grant select on public.profiles to anon, authenticated;
grant select, insert, update, delete on public.profiles to authenticated;

grant select, insert, update, delete on public.friendships to authenticated;
grant select, insert, update, delete on public.friend_groups to authenticated;
grant select, insert, update, delete on public.friend_group_members to authenticated;

grant select, insert, update, delete on public.memories to authenticated;
grant select, insert, update, delete on public.memory_photos to authenticated;
grant select, insert, update, delete on public.memory_shares to authenticated;
grant select, insert, update, delete on public.memory_share_groups to authenticated;
grant select, insert, update, delete on public.comments to authenticated;
grant select, insert, update, delete on public.likes to authenticated;
grant select, insert, update, delete on public.reports to authenticated;
grant select, insert on public.security_events to authenticated;
grant select on public.moderators to authenticated;

grant usage, select on all sequences in schema public to authenticated;

-- S'assurer que RLS reste actif (sécurité)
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
