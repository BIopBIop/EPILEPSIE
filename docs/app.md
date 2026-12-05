# Dossier `app`

Le dossier `app` contient les routes et les fichiers spécifiques à l'App Router de Next.js. Chaque dossier qui contient un `page.tsx` devient une route accessible depuis le navigateur.

Les pages restent fines : elles vérifient la session si nécessaire, chargent les données côté serveur et délèguent l'affichage aux composants des [`../features/`](../features/).

## Arborescence

```text
app/
├─ layout.tsx
├─ page.tsx
├─ globals.css
├─ about/page.tsx
├─ contact/page.tsx
├─ articles/page.tsx
├─ associations/page.tsx
├─ annuaire/page.tsx
├─ traitements/page.tsx
├─ confidentialite/page.tsx
├─ mentions-legales/page.tsx
├─ connexion/page.tsx
├─ inscription/page.tsx
├─ mot-de-passe-oublie/page.tsx
├─ reinitialiser-mot-de-passe/page.tsx
├─ calendrier/page.tsx
├─ rendez-vous/page.tsx
├─ mes-traitements/page.tsx
├─ statistiques/page.tsx
├─ statistiques-globales/page.tsx
├─ parametres/compte/page.tsx
├─ urgence/
│  ├─ page.tsx
│  └─ modifier/page.tsx
├─ api/auth/[...all]/route.ts
├─ api/statistiques-globales/actualiser/route.ts
└─ generated/prisma/       # client Prisma généré, ignoré par Git
```

## Fichiers principaux

| Fichier | Rôle |
| --- | --- |
| [`layout.tsx`](../app/layout.tsx) | Layout global (`lang="fr"`) : navigation, contenu principal et footer. |
| [`page.tsx`](../app/page.tsx) | Page d'accueil avec le calendrier de démonstration. |
| [`globals.css`](../app/globals.css) | Styles CSS globaux et styles Tailwind. |
| [`api/auth/[...all]/route.ts`](../app/api/auth/[...all]/route.ts) | Route catch-all utilisée par Better Auth. |
| [`generated/prisma/`](../app/generated/prisma/) | Client Prisma généré automatiquement. Ne pas modifier manuellement. |

## Routes disponibles

### Pages publiques

| URL | Fichier | Contenu |
| --- | --- | --- |
| `/` | [`page.tsx`](../app/page.tsx) | Calendrier de démonstration avec des données fictives. |
| `/about` | [`about/page.tsx`](../app/about/page.tsx) | À propos (titre seul pour l'instant). |
| `/contact` | [`contact/page.tsx`](../app/contact/page.tsx) | Contact (titre seul pour l'instant). |
| `/articles` | [`articles/page.tsx`](../app/articles/page.tsx) | Articles d'Épilepsie-France et de la FFRE. |
| `/associations` | [`associations/page.tsx`](../app/associations/page.tsx) | Associations par pays. |
| `/annuaire` | [`annuaire/page.tsx`](../app/annuaire/page.tsx) | Annuaires officiels et centres spécialisés. |
| `/traitements` | [`traitements/page.tsx`](../app/traitements/page.tsx) | Familles de traitements. 404 en production tant qu'une fiche n'a pas de relecture médicale. |
| `/confidentialite` | [`confidentialite/page.tsx`](../app/confidentialite/page.tsx) | Politique de confidentialité (des champs restent `[À COMPLÉTER]`). |
| `/mentions-legales` | [`mentions-legales/page.tsx`](../app/mentions-legales/page.tsx) | Mentions légales (des champs restent `[À COMPLÉTER]`). |
| `/statistiques-globales` | [`statistiques-globales/page.tsx`](../app/statistiques-globales/page.tsx) | Statistiques globales anonymisées des utilisateurs qui ont consenti (dernier instantané quotidien, filtres dans l'URL). |
| `/urgence` | [`urgence/page.tsx`](../app/urgence/page.tsx) | Fiche d'urgence : vierge pour un visiteur, personnelle pour un utilisateur connecté. |

### Authentification

| URL | Fichier | Contenu |
| --- | --- | --- |
| `/connexion` | [`connexion/page.tsx`](../app/connexion/page.tsx) | Connexion, et bouton de connexion de développement si activé. |
| `/inscription` | [`inscription/page.tsx`](../app/inscription/page.tsx) | Création de compte. |
| `/mot-de-passe-oublie` | [`mot-de-passe-oublie/page.tsx`](../app/mot-de-passe-oublie/page.tsx) | Demande d'un lien de réinitialisation. |
| `/reinitialiser-mot-de-passe` | [`reinitialiser-mot-de-passe/page.tsx`](../app/reinitialiser-mot-de-passe/page.tsx) | Nouveau mot de passe à partir du `token` de l'URL. |
| `/api/auth/*` | [`api/auth/[...all]/route.ts`](../app/api/auth/[...all]/route.ts) | API Better Auth. |
| `/api/statistiques-globales/actualiser` | [`api/statistiques-globales/actualiser/route.ts`](../app/api/statistiques-globales/actualiser/route.ts) | Recalcul quotidien des statistiques globales, réservé à la tâche planifiée (`Authorization: Bearer CRON_SECRET`). |

### Pages privées

| URL | Fichier | Contenu |
| --- | --- | --- |
| `/calendrier` | [`calendrier/page.tsx`](../app/calendrier/page.tsx) | Calendrier personnel, export PDF, encadré des 3 prochains rendez-vous et invitation à contribuer aux statistiques globales tant qu'elle est sans réponse. |
| `/rendez-vous` | [`rendez-vous/page.tsx`](../app/rendez-vous/page.tsx) | Rendez-vous médicaux : vue calendrier, à venir, historique, préparation de consultation. |
| `/mes-traitements` | [`mes-traitements/page.tsx`](../app/mes-traitements/page.tsx) | Suivi des traitements : rappels, prises du jour, traitements actifs et archivés, historique des prises (30 jours). À ne pas confondre avec la page d'information publique `/traitements`. |
| `/statistiques` | [`statistiques/page.tsx`](../app/statistiques/page.tsx) | Statistiques personnelles, invitation à contribuer aux statistiques globales (sans réponse) et lien vers `/statistiques-globales`. |
| `/parametres/compte` | [`parametres/compte/page.tsx`](../app/parametres/compte/page.tsx) | Gestion du compte : informations, nom, mot de passe, déconnexion, choix de participation aux statistiques globales, export JSON, suppression. L'ancienne adresse `/compte` y est redirigée ([`../next.config.ts`](../next.config.ts)). |
| `/urgence/modifier` | [`urgence/modifier/page.tsx`](../app/urgence/modifier/page.tsx) | Saisie de la fiche d'urgence. |

## Protection des pages privées

La protection se fait en deux niveaux :

1. [`../proxy.ts`](../proxy.ts) redirige vers `/connexion` toute requête sans cookie de session sur `/calendrier`, `/rendez-vous`, `/mes-traitements`, `/statistiques`, `/parametres/*` et `/urgence/modifier`. Ce contrôle est rapide mais ne valide pas la session.
2. Chaque page appelle `auth.api.getSession(...)` côté serveur et redirige vers `/connexion` si la session est absente ou invalide. C'est ce contrôle qui fait foi.

Exemple avec [`calendrier/page.tsx`](../app/calendrier/page.tsx) :

```ts
await connection(); // la page dépend de la requête : pas de pré-rendu

const session = await auth.api.getSession({ headers: await headers() });
if (!session) redirect("/connexion");

// Lecture filtrée par l'utilisateur de la session (features/calendar/repository.ts)
const seizures = await listSeizures(session.user.id);
```

Le projet active `cacheComponents` : le contenu qui dépend de la requête (session, cookies, `searchParams`) est placé dans un composant asynchrone entouré de `<Suspense>`.

## Conventions

- Les composants sont des Server Components par défaut.
- Ajouter `"use client"` uniquement lorsqu'un composant utilise un état, un effet ou des événements navigateur.
- Les composants fonctionnels sont regroupés dans [`../features/`](../features/).
- Les composants de structure partagée sont dans [`../components/`](../components/).
- Les accès à Prisma et aux données privées restent côté serveur, avec un `select` explicite.
- Une nouvelle page privée doit être ajoutée au `matcher` de [`../proxy.ts`](../proxy.ts) et vérifier elle-même la session.
- Utiliser l'alias `@/` pour les imports internes.
- Ne jamais exposer `DATABASE_URL`, `BETTER_AUTH_SECRET` ou une autre variable secrète au navigateur.

## Génération Prisma

Le dossier [`generated/prisma/`](../app/generated/prisma/) est produit par `prisma generate` et ignoré par Git. Après une modification du schéma Prisma, régénérer le client avec :

```bash
pnpm exec prisma generate
```

Le dossier généré ne doit pas être édité à la main.
