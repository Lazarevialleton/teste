# Souvenirs du Monde

Plateforme web immersive pour déposer, consulter et partager des souvenirs géolocalisés sur un globe 3D.

## Stack

- Next.js 14 (App Router) + TypeScript
- Supabase (Postgres + Auth email/pseudo/mot de passe + OAuth + Storage + RLS)
- react-globe.gl / Three.js
- Nominatim / OpenStreetMap pour la recherche géographique (gratuit)

## Nouveautés par rapport au premier MVP

- Inscription obligatoire: e-mail + pseudo unique + mot de passe, confirmation e-mail.
- Connexion classique au pseudo (résolution sécurisée pseudo -> e-mail).
- Réinitialisation mot de passe: e-mail + pseudo, réponse neutre, lien temporaire à usage unique.
- Profils publics consultables par pseudo avec souvenirs publics uniquement.
- Galerie photos avec agrandissement (lightbox).
- Visibilité du nombre de likes configurable par l'auteur.
- Commentaires activables/désactivables + réponses selon réglage, modification/suppression de ses commentaires.
- Paramètres: photo de profil, mot de passe, e-mail avec vérification, amis/groupes, préférences, suppression de compte.
- Boussole de redressement, recherche de lieux, labels progressifs et zoom/dézoom.

## Démarrage

1. `npm install`
2. `cp .env.example .env.local` puis renseigner Supabase (URL, clé anon, `NEXT_PUBLIC_SITE_URL`) et optionnellement `SUPABASE_SERVICE_ROLE_KEY` pour la suppression de compte depuis l'UI.
3. Dans Supabase SQL Editor, appliquer dans l'ordre:
   - `supabase/migrations/0001_init.sql`
   - `supabase/migrations/0002_functions.sql`
   - `supabase/migrations/0003_spec_update.sql`
4. Auth Supabase:
   - activer Email/Password + confirmation d'e-mail;
   - ajouter les redirect URLs `http://localhost:3000/auth/callback` (et prod);
   - configurer Google/Apple OAuth si utilisé;
   - limiter les tentatives de connexion selon les options Supabase disponibles.
5. `npm run dev` puis ouvrir http://localhost:3000.

## Sécurité

- RLS stricte sur toutes les tables: public = utilisateurs connectés, private = auteur + partages utilisateurs/groupes.
- Aucun souvenir privé (ni photo, ni commentaire, ni like) n'est renvoyé à un utilisateur non autorisé.
- Photos de souvenirs dans un bucket privé avec URLs signées; photos de profil dans un bucket public séparé.
- Pseudo unique + règle des 20 jours appliquée par trigger SQL.
- Validation serveur des formulaires et API.
- Journal `security_events` pour les événements sensibles.

## Limites connues / production

- Suppression de compte: les données liées sont supprimées en cascade; les fichiers du storage doivent être purgés séparément (cron/edge function) et `SUPABASE_SERVICE_ROLE_KEY` doit rester côté serveur.
- Modération: API prête pour modérateurs (`public.moderators`), interface admin à créer.
- Rate limiting avancé: s'appuyer sur Supabase/Edge + ajouter par ex. Upstash Redis en production.
- Labels cartographiques: Nominatim gratuit avec limitation de requêtes; pour un usage intensif, prévoir un fournisseur payant ou cache serveur.
- Node 22 recommandé par Supabase (l'environnement courant utilise Node 20, le build passe).

## Commandes

- `npm run dev`, `npm run build`, `npm run start`, `npm run lint`
