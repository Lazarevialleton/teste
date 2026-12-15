-- Fonctions complémentaires

-- Règle pseudo: 1er changement immédiat, puis 20 jours entre changements (contrôle serveur/DB)
create or replace function public.enforce_username_change_rules()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if new.username is distinct from old.username then
    if old.username_changed_at is not null then
      if old.username_changed_at > now() - interval '20 days' then
        raise exception 'Le pseudo ne peut être modifié qu''une fois tous les 20 jours.';
      end if;
    end if;
    new.username_changed_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_username_guard on public.profiles;
create trigger profiles_username_guard
before update on public.profiles
for each row execute procedure public.enforce_username_change_rules();

-- Recherche de profils par pseudo (pour ajout d'amis). Retourne uniquement des champs publics.
-- Accessible aux utilisateurs authentifiés; ne révèle pas les souvenirs.
create or replace function public.search_profiles(q text)
returns table (id uuid, username text, display_name text, avatar_url text)
language sql stable security definer set search_path = public
as $$
  select p.id, p.username, p.display_name, p.avatar_url
  from public.profiles p
  where auth.uid() is not null
    and p.id <> auth.uid()
    and (p.username ilike '%' || trim(q) || '%' or coalesce(p.display_name,'') ilike '%' || trim(q) || '%')
  order by p.username
  limit 20;
$$;

-- Profils lisibles par tout utilisateur authentifié (champs publics uniquement: pseudo, avatar, bio).
-- Nécessaire pour afficher l'auteur d'un souvenir public/partagé. Les emails restent dans auth.users (non exposé).
drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select" on public.profiles
for select to authenticated
using (auth.uid() is not null);

-- Vue pratique pour les compteurs (optionnel, lecture via RLS sur memories)
create or replace view public.memory_stats as
select
  m.id as memory_id,
  count(distinct l.user_id) as likes_count,
  count(distinct c.id) as comments_count
from public.memories m
left join public.likes l on l.memory_id = m.id
left join public.comments c on c.memory_id = m.id
group by m.id;
