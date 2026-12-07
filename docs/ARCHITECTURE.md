# Architecture

## Vue d'ensemble

Le site est une application Next.js utilisant l'App Router. L'architecture sépare les routes, les fonctionnalités métier, les composants d'interface, l'infrastructure et la persistance des données.

```text
app/                         # Routes et composition des pages
├─ [locale]/                 # Segment racine : langue de la page (fr, en), absent des URL
│  ├─ layout.tsx             # Layout racine (<html lang>, I18nProvider)
│  ├─ page.tsx               # Accueil et calendrier de démonstration
│  ├─ calendrier/            # Page personnelle protégée
│  ├─ connexion/             # Connexion
│  └─ inscription/           # Inscription
└─ api/auth/[...all]/        # Handlers Better Auth

features/                    # Logique métier par domaine
├─ auth/                     # Authentification et session
└─ calendar/                 # Crises, calendrier et export PDF

components/                  # UI réutilisable
├─ layout/                   # Navbar et Footer
└─ ui/                       # Système de design (briques visuelles sans logique métier)

lib/                         # Infrastructure partagée
├─ prisma.ts                 # Client Prisma (adaptateur Neon ou pg selon l'URL)
├─ database-driver.ts        # Choix du pilote et détection d'une base locale
├─ email.ts                  # Emails Resend, écrits dans le terminal en développement
└─ i18n/                     # Langues : dictionnaires, détection, dates et nombres

prisma/                      # Schéma et migrations
docs/                        # Documentation du projet
```

## Responsabilités

| Couche | Responsabilité |
| --- | --- |
| `app/` | Déclarer les routes, charger les données initiales et composer les layouts. |
| `features/` | Porter la logique métier et les composants spécifiques à un domaine. |
| `components/` | Fournir des composants UI partagés, sans logique métier spécifique. |
| `lib/` | Centraliser les intégrations techniques et les utilitaires d'infrastructure. |
| `prisma/` | Décrire la base et versionner ses évolutions. |

## Flux principal

### Calendrier personnel

1. La route `app/[locale]/calendrier/page.tsx` vérifie la session côté serveur.
2. Elle redirige vers `/connexion` si aucune session n'est trouvée.
3. Elle charge les crises avec Prisma en filtrant par `session.user.id`.
4. `features/calendar/SeizureCalendar.tsx` affiche les données côté client.
5. Les ajouts, modifications et suppressions utilisent les Server Actions de `features/calendar/actions.ts`, qui délèguent la logique métier à `service.ts` et l'accès aux données à `repository.ts`, puis renvoient un `ActionResult` (`{ ok, data }` ou `{ ok: false, error: { code, message } }`).

### Statistiques globales anonymisées

1. L'utilisateur donne ou refuse son accord (`ConsentForm` -> Server Action `saveMyStatsConsent` -> table `StatsConsent`).
2. Chaque jour, la tâche planifiée appelle `/api/statistiques-globales/actualiser` avec `CRON_SECRET`.
3. La route lit les données des seuls consentants sans identifiant (`loadCommunityStatsInput`), calcule les agrégats en masquant les petits effectifs (`computeCommunityStats`) et enregistre l'instantané du jour (`saveSnapshot`).
4. La page publique `/statistiques-globales` n'affiche que le dernier instantané : elle ne lit jamais les tables des utilisateurs.

### Langue d'une page

1. `proxy.ts` choisit la langue : cookie `langue`, sinon en-tête `Accept-Language`, sinon français.
2. Il réécrit `/calendrier` en `/{langue}/calendrier` sans changer l'URL visible ni poser de cookie.
3. Le layout `app/[locale]/layout.tsx` pose `<html lang>` et fournit la langue aux Client Components (`I18nProvider`) ; les Server Components la lisent avec `getI18n()` (paramètre racine `next/root-params`).
4. Le sélecteur de langue appelle `changeLanguage`, qui pose le cookie et, pour un utilisateur connecté, enregistre `user.locale`. À la connexion, Better Auth repose le cookie depuis `user.locale`.
5. Les données restent stockées sous forme normalisée (codes, dates `AAAA-MM-JJ`, instants UTC) : seule leur présentation dépend de la langue.

### Authentification

1. `AuthForm` appelle `authClient` depuis le navigateur (email ou identifiant, plugin `username`).
2. Better Auth reçoit les requêtes via `app/api/auth/[...all]/route.ts`.
3. L'adaptateur Prisma enregistre les utilisateurs, sessions et comptes dans PostgreSQL.
4. Les routes serveur utilisent `auth.api.getSession(...)` pour contrôler l'accès.

## Règles de dépendance

- Les routes peuvent utiliser les features, les composants partagés et l'infrastructure.
- Une feature peut utiliser `lib/` et ses propres modules, mais ne doit pas dépendre d'une autre feature sans raison claire.
- Un Client Component ne doit jamais importer Prisma, `auth` serveur ou une variable secrète.
- Les données privées sont chargées et filtrées côté serveur avant d'être transmises au client.
