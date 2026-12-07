# Dossier `app`

Le dossier `app` contient les routes et les fichiers spécifiques à l'App Router de Next.js. Chaque dossier qui contient un `page.tsx` devient une route accessible depuis le navigateur.

Les pages restent fines : elles vérifient la session si nécessaire, chargent les données côté serveur et délèguent l'affichage aux composants des [`../features/`](../features/).

## Arborescence

```text
app/
├─ globals.css
├─ favicon.ico
├─ [locale]/                  # Segment racine : langue de la page (fr, en), absent des URL
│  ├─ layout.tsx              # Layout racine : <html lang>, I18nProvider, navigation, footer
│  ├─ page.tsx
│  ├─ not-found.tsx           # Page 404 traduite
│  ├─ [...rest]/page.tsx      # Adresse inconnue -> notFound()
│  ├─ about/page.tsx
│  ├─ contact/page.tsx
│  ├─ articles/page.tsx
│  ├─ associations/page.tsx
│  ├─ annuaire/page.tsx
│  ├─ annuaire/neurologues/page.tsx
│  ├─ traitements/page.tsx
│  ├─ confidentialite/page.tsx
│  ├─ mentions-legales/page.tsx
│  ├─ connexion/page.tsx
│  ├─ inscription/page.tsx
│  ├─ mot-de-passe-oublie/page.tsx
│  ├─ reinitialiser-mot-de-passe/page.tsx
│  ├─ calendrier/page.tsx
│  ├─ rendez-vous/page.tsx
│  ├─ mes-traitements/page.tsx
│  ├─ statistiques/page.tsx
│  ├─ statistiques-globales/page.tsx
│  ├─ parametres/compte/page.tsx
│  └─ urgence/
│     ├─ page.tsx
│     └─ modifier/page.tsx
├─ api/auth/[...all]/route.ts
├─ api/statistiques-globales/actualiser/route.ts
└─ generated/prisma/          # client Prisma généré, ignoré par Git
```

## Langue des pages

Toutes les pages sont sous le segment `[locale]`, qui est le segment racine (il n'y a pas de `app/layout.tsx`). L'URL visible ne contient pas la langue : [`../proxy.ts`](../proxy.ts) réécrit `/calendrier` en `/fr/calendrier` ou `/en/calendrier` selon le cookie `langue`, puis la langue du navigateur, puis le français.

- Les pages lisent la langue avec `getI18n()` ([`../lib/i18n/server.ts`](../lib/i18n/server.ts)) et leurs textes dans les dictionnaires, jamais en dur.
- Chaque page déclare son titre avec `generateMetadata` (et non une constante `metadata`), pour qu'il soit traduit.
- `generateStaticParams` du layout prérend chaque page publique en `fr` et en `en`.
- Une adresse inconnue est reçue par `[...rest]/page.tsx`, qui affiche `not-found.tsx` dans le layout et la langue du visiteur.
- Les routes `api/` ne sont pas sous `[locale]` : elles ne passent pas par la réécriture.

Voir [`../lib/i18n/README.md`](../lib/i18n/README.md) pour le fonctionnement complet et l'ajout d'une langue.

## Fichiers principaux

| Fichier | Rôle |
| --- | --- |
| [`[locale]/layout.tsx`](../app/[locale]/layout.tsx) | Layout racine : `<html lang>` selon la langue, polices Inter et Lexend (`next/font`), `I18nProvider`, navigation, contenu principal et footer. Les pages annexes utilisent le gabarit `Page` de [`components/ui/Layout.tsx`](../components/ui/Layout.tsx). |
| [`[locale]/not-found.tsx`](../app/[locale]/not-found.tsx) | Page 404 traduite. |
| [`[locale]/[...rest]/page.tsx`](../app/[locale]/[...rest]/page.tsx) | Reçoit toute adresse sans page et appelle `notFound()`. |
| [`[locale]/page.tsx`](../app/[locale]/page.tsx) | Page d'accueil avec le calendrier de démonstration. |
| [`globals.css`](../app/globals.css) | Styles CSS globaux et styles Tailwind. |
| [`api/auth/[...all]/route.ts`](../app/api/auth/[...all]/route.ts) | Route catch-all utilisée par Better Auth. |
| [`generated/prisma/`](../app/generated/prisma/) | Client Prisma généré automatiquement. Ne pas modifier manuellement. |

## Routes disponibles

### Pages publiques

| URL | Fichier | Contenu |
| --- | --- | --- |
| `/` | [`[locale]/page.tsx`](../app/[locale]/page.tsx) | Calendrier de démonstration avec des données fictives. |
| `/about` | [`[locale]/about/page.tsx`](../app/[locale]/about/page.tsx) | À propos : but du site, engagements (gratuit, données privées, open source, simple), avertissement « pas un dispositif médical », liens vers le code source et la page Contact. Textes : `t.about`. |
| `/contact` | [`[locale]/contact/page.tsx`](../app/[locale]/contact/page.tsx) | Contact : rappel des numéros d'urgence (15, 112), moyens de contact sur GitHub (idée ou bug, faille de sécurité en signalement privé, contribution), avertissement « les issues sont publiques », lien vers la confidentialité, associations et annuaire. Aucun formulaire ni email : rien n'est envoyé au serveur. Textes : `t.contact`. |
| `/articles` | [`[locale]/articles/page.tsx`](../app/[locale]/articles/page.tsx) | Articles d'Épilepsie-France et de la FFRE. |
| `/associations` | [`[locale]/associations/page.tsx`](../app/[locale]/associations/page.tsx) | Associations par pays. |
| `/annuaire` | [`[locale]/annuaire/page.tsx`](../app/[locale]/annuaire/page.tsx) | Annuaires officiels et centres spécialisés, lien vers la carte des neurologues. |
| `/annuaire/neurologues` | [`[locale]/annuaire/neurologues/page.tsx`](../app/[locale]/annuaire/neurologues/page.tsx) | Carte de France des neurologues en exercice (Annuaire Santé) : clic sur une région → liste des neurologues ; région, département, ville et tri dans l'URL (`?region=bretagne&departement=35&ville=rennes&tri=ville&page=2`), 30 neurologues par page. Rien n'est enregistré. |
| `/traitements` | [`[locale]/traitements/page.tsx`](../app/[locale]/traitements/page.tsx) | Familles de traitements. 404 en production tant qu'une fiche n'a pas de relecture médicale. |
| `/confidentialite` | [`[locale]/confidentialite/page.tsx`](../app/[locale]/confidentialite/page.tsx) | Politique de confidentialité (des champs restent `[À COMPLÉTER]`). Texte juridique en français seulement : les autres langues affichent un avertissement. |
| `/mentions-legales` | [`[locale]/mentions-legales/page.tsx`](../app/[locale]/mentions-legales/page.tsx) | Mentions légales (des champs restent `[À COMPLÉTER]`). Texte en français seulement, comme la politique de confidentialité. |
| `/statistiques-globales` | [`[locale]/statistiques-globales/page.tsx`](../app/[locale]/statistiques-globales/page.tsx) | Statistiques globales anonymisées des utilisateurs qui ont consenti (dernier instantané quotidien, filtres dans l'URL). |
| `/urgence` | [`[locale]/urgence/page.tsx`](../app/[locale]/urgence/page.tsx) | Fiche d'urgence : vierge pour un visiteur, personnelle pour un utilisateur connecté. |

### Authentification

| URL | Fichier | Contenu |
| --- | --- | --- |
| `/connexion` | [`[locale]/connexion/page.tsx`](../app/[locale]/connexion/page.tsx) | Connexion, et bouton de connexion de développement si activé. |
| `/inscription` | [`[locale]/inscription/page.tsx`](../app/[locale]/inscription/page.tsx) | Création de compte. |
| `/mot-de-passe-oublie` | [`[locale]/mot-de-passe-oublie/page.tsx`](../app/[locale]/mot-de-passe-oublie/page.tsx) | Demande d'un lien de réinitialisation. |
| `/reinitialiser-mot-de-passe` | [`[locale]/reinitialiser-mot-de-passe/page.tsx`](../app/[locale]/reinitialiser-mot-de-passe/page.tsx) | Nouveau mot de passe à partir du `token` de l'URL. |
| `/api/auth/*` | [`api/auth/[...all]/route.ts`](../app/api/auth/[...all]/route.ts) | API Better Auth. |
| `/api/statistiques-globales/actualiser` | [`api/statistiques-globales/actualiser/route.ts`](../app/api/statistiques-globales/actualiser/route.ts) | Recalcul quotidien des statistiques globales, réservé à la tâche planifiée (`Authorization: Bearer CRON_SECRET`). |

### Pages privées

| URL | Fichier | Contenu |
| --- | --- | --- |
| `/calendrier` | [`[locale]/calendrier/page.tsx`](../app/[locale]/calendrier/page.tsx) | Calendrier personnel, export PDF, encadré des 3 prochains rendez-vous et invitation à contribuer aux statistiques globales tant qu'elle est sans réponse. |
| `/rendez-vous` | [`[locale]/rendez-vous/page.tsx`](../app/[locale]/rendez-vous/page.tsx) | Rendez-vous médicaux : vue calendrier, à venir, historique, préparation de consultation. |
| `/mes-traitements` | [`[locale]/mes-traitements/page.tsx`](../app/[locale]/mes-traitements/page.tsx) | Suivi des traitements : rappels, prises du jour, traitements actifs et archivés, historique des prises (30 jours). À ne pas confondre avec la page d'information publique `/traitements`. |
| `/statistiques` | [`[locale]/statistiques/page.tsx`](../app/[locale]/statistiques/page.tsx) | Statistiques personnelles, invitation à contribuer aux statistiques globales (sans réponse) et lien vers `/statistiques-globales`. |
| `/parametres/compte` | [`[locale]/parametres/compte/page.tsx`](../app/[locale]/parametres/compte/page.tsx) | Gestion du compte : informations, nom, mot de passe, déconnexion, langue, choix de participation aux statistiques globales, export JSON, suppression. L'ancienne adresse `/compte` y est redirigée ([`../next.config.ts`](../next.config.ts)). |
| `/urgence/modifier` | [`[locale]/urgence/modifier/page.tsx`](../app/[locale]/urgence/modifier/page.tsx) | Saisie de la fiche d'urgence. |

## Protection des pages privées

La protection se fait en deux niveaux :

1. [`../proxy.ts`](../proxy.ts) redirige vers `/connexion` toute requête sans cookie de session sur `/calendrier`, `/rendez-vous`, `/mes-traitements`, `/statistiques`, `/parametres/*` et `/urgence/modifier`. Ce contrôle est rapide mais ne valide pas la session.
2. Chaque page appelle `auth.api.getSession(...)` côté serveur et redirige vers `/connexion` si la session est absente ou invalide. C'est ce contrôle qui fait foi.

Exemple avec [`[locale]/calendrier/page.tsx`](../app/[locale]/calendrier/page.tsx) :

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
- Une nouvelle page se crée sous `[locale]/`. Une page privée doit être ajoutée à `PROTECTED_PATHS` (ou `PROTECTED_PREFIXES`) de [`../proxy.ts`](../proxy.ts) et vérifier elle-même la session.
- Aucun texte d'interface en dur : ajouter la clé dans `lib/i18n/messages/fr.ts` et sa traduction dans `en.ts`.
- Utiliser l'alias `@/` pour les imports internes.
- Ne jamais exposer `DATABASE_URL`, `BETTER_AUTH_SECRET` ou une autre variable secrète au navigateur.

## Génération Prisma

Le dossier [`generated/prisma/`](../app/generated/prisma/) est produit par `prisma generate` et ignoré par Git. Après une modification du schéma Prisma, régénérer le client avec :

```bash
npx prisma generate
```

Le dossier généré ne doit pas être édité à la main.
