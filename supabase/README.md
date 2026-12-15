# Supabase setup

## 1. Créer un projet
- Créez un projet sur https://supabase.com (offre gratuite suffisante pour démarrer).

## 2. Variables d'environnement
Copiez `.env.example` en `.env.local` à la racine du projet puis renseignez :
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

## 3. Appliquer les migrations SQL
Dans le SQL Editor Supabase, exécutez dans l'ordre :
1. `migrations/0001_init.sql`
2. `migrations/0002_functions.sql`

## 4. Auth
- Activez Email/Password.
- Ajoutez les Redirect URLs :
  - `http://localhost:3000/auth/callback`
  - `https://VOTRE-DOMAINE/auth/callback`
- Pour Google/Apple, configurez les providers OAuth dans Supabase (les boutons sont déjà intégrés).

## 5. Stockage
La migration crée le bucket privé `memory-photos` et les policies associées.
Les fichiers sont stockés sous le chemin: `{user_id}/{memory_id}/{filename}`.

## 6. Vérification sécurité (recommandé)
- Créez 2 comptes A et B.
- A crée un souvenir **privé** (sans partage) : B ne doit ni le voir sur le globe, ni via l'API `/api/souvenirs`, ni via `/api/souvenirs/{id}`.
- A partage le souvenir avec B : B le voit immédiatement.
- A retire B / repasse en privé : B perd l'accès immédiatement.
