# HABITUS

Application mobile catholique pour installer, jour après jour, des habitudes spirituelles : prière, Bible, sacrements, charité. Gamification douce (XP, niveaux, badges, défis), calendrier liturgique calculé, statistiques honnêtes.

**Stack :** Expo SDK 58 · React Native 0.88 · TypeScript strict · Expo Router · Zustand (persisté) · TanStack Query · React Hook Form + Zod · Reanimated 4 · Expo Notifications · Supabase (auth, Postgres, RLS) · Lucide · Vitest.

---

## 1. Lancer le projet

Prérequis : Node 20+ (testé avec Node 22), npm, l'app **Expo Go** sur le téléphone, ou un émulateur Android.

```bash
npm install
npm start          # QR code à scanner avec Expo Go
npm run android    # émulateur / appareil Android branché
npm run web        # version web responsive
```

Contrôles qualité :

```bash
npm run typecheck  # tsc --noEmit (strict)
npm test           # 49 tests du moteur métier (XP, séries, défis, liturgie, notifications)
npm run lint       # expo lint
npm run build:web  # export statique dans dist/
```

### Modes de fonctionnement

| Mode | Quand | Données |
|---|---|---|
| **Local** | Par défaut, sans compte | Sur l'appareil uniquement (AsyncStorage) |
| **Démo** | « Découvrir avec des données de démonstration » à l'accueil | Jeu fictif (5 habitudes, 3 défis, 30 jours d'historique). Les données réelles sont mises de côté, puis restaurées en quittant la démo. Jamais synchronisé. Bouton « Réinitialiser la démo » dans Préférences. |
| **Compte** | Après connexion Supabase | Local d'abord, puis synchronisé (file d'attente hors ligne) |

L'application fonctionne entièrement **sans Supabase**.

## 2. Variables d'environnement

```bash
cp .env.example .env
```

```
EXPO_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJ...
```

- Seule la clé **anon** (publique, protégée par RLS) va dans le client. **Ne mettez jamais la clé `service_role`** dans ce fichier ni dans le code.
- `.env` est ignoré par git. Vides, ces variables laissent l'app en mode local/démo.
- Redémarrez `npm start` après modification.

## 3. Brancher Supabase

1. Créez un projet sur supabase.com.
2. **Schéma** : SQL Editor → collez et exécutez `supabase/migrations/20261212000000_init.sql`, puis `supabase/seed.sql` (catalogue des 20 défis et 8 badges).
   Avec la CLI : `supabase link --project-ref <ref>` puis `supabase db push`, puis exécutez `seed.sql`.
3. **Auth** → Providers → Email : activez *Email + mot de passe* et *Magic link*.
4. **Auth** → URL Configuration → *Redirect URLs* : ajoutez `habitus://auth` (lien magique sur mobile). Pour un build de développement Expo Go, ajoutez aussi l'URL `exp://…/--/auth` affichée par `npx expo start`.
5. Project Settings → API : copiez *Project URL* et *anon public key* dans `.env`.
6. Dans l'app : Profil → « Compte et synchronisation » → créer un compte. Les données locales existantes sont envoyées au serveur à la première connexion.

Le catalogue des défis/badges est généré depuis le code (une seule source de vérité) :

```bash
npm run db:seed   # régénère supabase/seed.sql
```

### Ce que garantit la base

- **RLS sur toutes les tables** : chaque utilisateur ne lit/écrit que ses lignes.
- **XP calculés côté serveur uniquement** : `habit_completions`, `challenge_completions`, `xp_transactions`, `user_badges`, `user_challenges` sont en lecture seule pour le client ; toute écriture passe par des fonctions `security definer` (`complete_habit`, `uncomplete_habit`, `upsert_user_challenge`, `validate_challenge_step`, `undo_challenge_step`, `delete_my_account`).
- **Pas de double XP** : contraintes uniques par occurrence, clé de source idempotente dans le journal d'XP, verrou consultatif par utilisateur, bonus de fin de défi versé une seule fois (index unique partiel).
- Récompenses des défis du catalogue imposées par le serveur ; statut « terminé » non forçable ; pas de date future.
- Annulation = transaction inverse (historique conservé), jamais de suppression d'XP.
- `delete_my_account()` : suppression RGPD en cascade.

Ces garanties ont été vérifiées sur un Postgres embarqué (PGlite) avec un faux schéma `auth` : 21 contrôles (idempotence, annulation, isolement RLS entre deux comptes, insertion directe d'XP refusée, bonus unique, verrouillage après fin, suppression en cascade).

## 4. Build Android

### APK de test (le plus simple, via EAS)

```bash
npm install -g eas-cli
eas login
eas build:configure      # associe le projet à votre compte Expo
eas build -p android --profile preview
```

Le lien de téléchargement de l'APK s'affiche à la fin. Profils dans `eas.json` : `development` (dev client), `preview` (APK interne), `production` (AAB pour le Play Store, `eas submit -p android`).

Les variables `EXPO_PUBLIC_*` doivent être disponibles au build : `eas env:create --name EXPO_PUBLIC_SUPABASE_URL --value ... --environment preview` (idem pour la clé anon).

### Build local (Android Studio + JDK 17)

```bash
npx expo prebuild -p android
npx expo run:android --variant release
```

Identifiant d'application : `app.habitus.mobile` (modifiable dans `app.json`).

## 5. Architecture

```
src/
  app/               Écrans (Expo Router) : (tabs)/ accueil, défis, créer, progrès, profil ; habit/, challenge/, day/, …
  domain/            Règles métier pures et testées : dates, fréquences, XP/niveaux, séries, défis, stats, badges, liturgie, moteur
  data/              Catalogues : modèles d'habitudes, défis, versets (références exactes), images, jeu démo
  store/             Zustand persisté : état, actions, file de synchronisation
  sync/              Client Supabase optionnel, outbox, envoi/récupération
  services/          Notifications locales, haptique, export RGPD, confirmations
  components/        Système de design (ui/), cartes, graphiques, célébrations
  theme/             Jetons (palette, typo, espacements), clair/sombre
supabase/            Migration SQL + seed
tests/               Vitest (moteur, domaine, liturgie, dans plusieurs fuseaux)
```

Principes : *local-first* (chaque action est validée localement par le moteur, puis mise en file pour le serveur qui la revalide) ; dates en jour local `YYYY-MM-DD` (pas de bascule de fuseau à minuit) ; aucune donnée inventée dans les statistiques (jours sans suivi affichés vides).

## 6. Fonctionnalités terminées

- Onboarding 5 écrans (intentions, routine, premier défi, prénom), passable, modifiable ensuite.
- Accueil : salutation, date, série, saison liturgique, « Ma journée avec Dieu » animé, liste du jour, coche/décoche sans double XP, défi en cours, **parole du jour** tirée des lectures de la messe.
- **Lectures du jour** : première lecture, psaume (ou cantique), deuxième lecture et Évangile avec acclamation, selon le calendrier de la région choisie ; navigation entre les jours ; plusieurs messes quand il y en a (Noël, Rameaux…). Source : API publique d'AELF (traduction liturgique officielle), avec mention de la source. Les lectures consultées restent disponibles hors ligne (10 jours). La parole du jour est, par défaut, la citation retenue par AELF comme titre de l'Évangile ; « Retenir cette parole » permet d'en choisir une autre (première ou deuxième lecture). Hors connexion et sans lecture enregistrée, l'accueil affiche un verset de la bibliothèque interne, signalé comme tel.
- Habitudes : création/édition depuis 25 modèles ou de zéro, 7 catégories, 5 fréquences (quotidien, certains jours, X fois/semaine, hebdo, tous les N jours), plusieurs fois par jour, rappel, XP configurable, date de début, désactivation, archivage, réordonnancement.
- Défis : catalogue de 20 (dont Avent, Carême, Semaine sainte, Octobre du Rosaire, neuvaines) aux dates calculées ; onglets À découvrir / Mes défis / Terminés ; une étape par jour, jour manqué sans perte, pause, abandon, recommencer ; défis personnalisés (durée ou sans fin, habitude liée, jours, objectif, rappel).
- XP : journal de transactions consultable, niveaux (En chemin → Enraciné), 8 badges avec médailles et célébration.
- Progrès : synthèse, calendrier mensuel cliquable (détail du jour, rattrapage de la veille, journal), graphiques 7 j / 30 j / 90 j / 1 an (habitudes par jour, taux de réalisation, série, catégories, prières par mois), bilan hebdomadaire bienveillant.
- Calendrier liturgique : temps et semaines, couleur, fêtes mobiles calculées (comput), transferts régionaux (France, Belgique, Suisse, Canada, États-Unis, universel), années futures.
- Notifications locales douces, par habitude, rappel du soir, rappels de défis, interrupteur global.
- Profil : prénom, avatar, niveau, badges, habitudes favorites, défis actifs ; préférences (thème clair/sombre/système, début de semaine, région liturgique, haptique) ; export JSON ; suppression des données / du compte.
- Supabase : e-mail + mot de passe, lien magique, synchronisation hors ligne avec file d'attente et coalescence, RLS, fonctions SQL sécurisées.
- Accessibilité : libellés, rôles, tailles de texte adaptatives plafonnées, contrastes, « réduire les animations » respecté, retours haptiques.

## 7. Limites connues / à faire

- **Testé** : typecheck, lint, 49 tests unitaires, migration SQL sur PGlite, rendu web mobile (390×844, clair et sombre). **Pas encore testé** sur un vrai téléphone ni contre une vraie instance Supabase : à faire avant publication.
- Lien magique : redirection `habitus://auth` pensée pour l'app native ; sur le web il faut ajouter l'URL du site dans Supabase et adapter `emailRedirectTo`.
- Le serveur vérifie les dates (pas de futur), l'idempotence et les montants, mais pas le calendrier de chaque habitude (jours prévus) ni la limite de rattrapage à la veille, qui sont appliqués côté client.
- Conflits de synchronisation : dernière écriture gagnante sur les habitudes ; les validations, elles, sont idempotentes.
- Interface en français uniquement (structure prête pour d'autres langues, textes non extraits).
- Pas de sélecteur d'heure/date natif : saisie `HH:MM` validée.
- Réordonnancement par flèches (pas de glisser-déposer).
- Notifications : locales uniquement (pas de push serveur) et indisponibles sur le web.
- Lectures du jour : dépendent du service public d'AELF (api.aelf.org), sans clé ni garantie de disponibilité. Pour une publication sur les stores, vérifier les conditions d'utilisation des textes auprès d'AELF. Pas d'analyse ni de commentaire des lectures pour l'instant.
- Versets de secours (hors connexion) : 32 références vérifiées une à une, mais une relecture d'après la traduction liturgique officielle (AELF) reste recommandée avant publication.
- Photos : Unsplash (licence libre), embarquées localement ; à remplacer par vos visuels si vous le souhaitez.
- Le fichier `LICENSE` provient du modèle Expo : remplacez-le par la licence de votre choix.
