# Calendrier Épilepsie

> **Statut :** le design n'est pas encore commencé, seules les fonctionnalités sont en place.

Application web de suivi des crises d'épilepsie. Elle permet de consulter un calendrier de démonstration, de créer un compte, d'enregistrer ses crises dans un calendrier personnel, de suivre ses statistiques, de gérer ses rendez-vous médicaux, de suivre ses traitements, de préparer une fiche d'urgence imprimable et d'exporter un journal PDF pour son médecin.

> Les données manipulées peuvent être des données de santé sensibles. Cette application est un projet en développement et ne remplace ni un dispositif médical ni un avis médical.

**Vous souhaitez contribuer ?** Le projet est open source et accueille les contributions : commencez par [`CONTRIBUTING.md`](./CONTRIBUTING.md) et les issues [`good first issue`](https://github.com/BIopBIop/EPILEPSIE/labels/good%20first%20issue). Pour une faille de sécurité, suivez [`SECURITY.md`](./SECURITY.md).

## Démarrage rapide

Il faut seulement **[Node.js 24](https://nodejs.org/)** (npm est fourni avec), **Git** et **[Docker](https://docs.docker.com/get-docker/) démarré** (Docker Desktop sous Windows et macOS). Aucun compte Neon, aucun secret à renseigner : la base PostgreSQL tourne dans Docker avec des données fictives.

Mêmes commandes sous Windows (PowerShell), macOS et Linux :

```bash
git clone https://github.com/BIopBIop/EPILEPSIE.git
cd EPILEPSIE
npm ci
cp .env.development.example .env
cp .env.test.example .env.test
npm run db:up
npm run db:setup
npm run dev
```

Ouvrir ensuite [http://localhost:3000/connexion](http://localhost:3000/connexion) et cliquer sur « Connexion de développement » (ou saisir `dev@example.com` / `dev-password-local-only`). Le calendrier, les statistiques, les rendez-vous et les traitements contiennent déjà des données **fictives** des six derniers mois.

En cas de problème :

- `npm ci` signale une version de Node : vérifier `node --version`, qui doit afficher `v24` ou plus.
- `npm ci` refuse le script d'installation d'un paquet : la liste des paquets autorisés (`allowScripts` dans `package.json`, voir [Gestionnaire de paquets](#gestionnaire-de-paquets-npm)) doit être complétée.
- `npm run db:up` échoue : vérifier que Docker Desktop est lancé, ou que le port 5432 n'est pas déjà pris (voir [Démarrage local](#démarrage-local-sans-compte-neon)).

Le détail de chaque commande, les emails en développement et l'utilisation d'une base Neon sont décrits dans [Démarrage local](#démarrage-local-sans-compte-neon).

## Fonctionnalités

### Suivi personnel (compte requis)

- Calendrier personnel : ajout, modification et suppression de crises (date, heure, type, durée, déclencheur).
- Export PDF du journal sur le mois affiché, trois mois, six mois ou toutes les crises, avec un résumé statistique.
- Rendez-vous médicaux (`/rendez-vous`) : consultations et examens dans une vue calendrier, à venir et historique, notes et observations, choix d'un délai de rappel (envoi pas encore disponible), récapitulatif modifiable des crises depuis la dernière consultation, prochains rendez-vous sous le calendrier.
- Suivi des traitements (`/mes-traitements`) : médicaments, dose, fréquence, horaires et période, prises du jour marquées effectuées ou oubliées, historique des prises, archivage, rappels affichés dans la page (aucun email ni notification pour l'instant).
- Page de statistiques : total, répartition par type et déclencheur, crises par mois, durée moyenne, jours depuis la dernière crise.
- Statistiques globales anonymisées (`/statistiques-globales`, public) : participation facultative avec consentement explicite, recalcul automatique quotidien, valeurs concernant moins de 10 personnes masquées.
- Fiche d'urgence personnelle, modifiable et imprimable.
- Page « Gestion du compte » (menu de l'image utilisateur) : informations, nom, mot de passe, déconnexion, langue, export JSON des données et suppression définitive du compte.

### Accès public

- Accueil avec un calendrier de démonstration et des données fictives.
- Fiche d'urgence vierge à imprimer et à remplir à la main.
- Articles d'Épilepsie-France et de la Fondation Française pour la Recherche sur l'Épilepsie.
- Associations, annuaire des centres spécialisés et présentation des traitements (France, Belgique, Suisse).
- Carte de France des neurologues en exercice : un clic sur une région affiche ses neurologues (données publiques de l'Annuaire Santé, sans information sur leurs disponibilités).
- Politique de confidentialité et mentions légales.
- Interface en français (par défaut) ou en anglais : langue du navigateur à la première visite, bouton « FR » de la barre de navigation, choix enregistré dans le compte et restauré à chaque connexion, dates et nombres au format de la langue (voir [`lib/i18n/README.md`](lib/i18n/README.md)).
- Thème clair (par défaut) ou thème sombre : bouton dans la barre de navigation et dans la gestion du compte, changement immédiat, choix mémorisé dans le navigateur (voir [`lib/theme/README.md`](lib/theme/README.md)).

### Compte et sécurité

- Inscription et connexion avec un simple identifiant et un mot de passe (sans email ni vérification), ou avec un email et un mot de passe (adresse vérifiée par email).
- Réinitialisation du mot de passe par email (Resend).
- Connexion de développement en un clic, désactivée en production.
- Pages privées protégées par un proxy et par une vérification de session côté serveur.
- En-têtes de sécurité HTTP et politique de sécurité du contenu (CSP) restrictive.

## Stack technique

| Technologie | Utilisation |
| --- | --- |
| [Next.js](https://nextjs.org/) 16 | Framework React, App Router, `cacheComponents`. |
| [React](https://react.dev/) 19 | Interface utilisateur. |
| [TypeScript](https://www.typescriptlang.org/) | Typage du code. |
| [Tailwind CSS](https://tailwindcss.com/) 4 | Styles et mise en page. |
| [Better Auth](https://www.better-auth.com/) | Inscription, connexion, sessions, vérification d'email, suppression de compte. |
| [Prisma](https://www.prisma.io/) 7 | ORM et migrations PostgreSQL. |
| [Neon](https://neon.tech/) | PostgreSQL serverless. |
| [Resend](https://resend.com/) | Envoi des emails transactionnels. |
| [jsPDF](https://github.com/parallax/jsPDF) + jspdf-autotable | Génération des exports PDF. |
| [sanitize-html](https://github.com/apostrophecms/sanitize-html) | Nettoyage du HTML des articles externes. |
| [Vitest](https://vitest.dev/) + Testing Library | Tests unitaires et d'intégration. |
| [Playwright](https://playwright.dev/) | Tests de bout en bout (E2E). |
| Docker | Construction et exécution en production. |

## Prérequis

- Node.js 24 ou plus récent, avec le npm 11 qu'il fournit (voir [Gestionnaire de paquets](#gestionnaire-de-paquets-npm)). Rien d'autre à installer pour les dépendances.
- [Docker](https://docs.docker.com/get-docker/) (Docker Desktop sous Windows et macOS) pour la base PostgreSQL locale. Aucun compte Neon n'est nécessaire pour développer.
- Pour la production uniquement : un projet PostgreSQL, recommandé avec [Neon](https://neon.tech/), et un compte [Resend](https://resend.com/) pour envoyer de vrais emails.
- Git pour récupérer le projet et versionner les migrations.

Vérifier les versions installées :

```bash
node --version
npm --version
```

## Gestionnaire de paquets (npm)

npm est le seul gestionnaire de paquets du projet : les versions exactes des dépendances sont fixées par [`package-lock.json`](./package-lock.json), à commiter avec `package.json`.

| Besoin | Commande |
| --- | --- |
| Installer exactement les versions du lockfile (clone, CI, Docker) | `npm ci` |
| Ajouter une dépendance | `npm install <paquet>` (`-D` pour le développement) |
| Lancer un script de `package.json` | `npm run <script>` (`npm test` pour les tests unitaires) |
| Lancer un outil installé (Prisma, Playwright…) | `npx <outil>` |

**Scripts d'installation des dépendances.** Un paquet peut exécuter du code dès son installation (`preinstall`, `install`, `postinstall`) : c'est la porte d'entrée habituelle d'un paquet compromis. Le projet n'autorise que les paquets listés dans le champ `allowScripts` de `package.json` ; les autres sont refusés (`false`) et leur script n'est jamais lancé. Le fichier [`.npmrc`](./.npmrc) active `strict-allow-scripts` : un paquet avec un script **non examiné** (nouvelle dépendance, nouvelle sous-dépendance) fait échouer `npm ci` au lieu de s'exécuter.

- Lister les scripts en attente : `npm approve-scripts --allow-scripts-pending`.
- Autoriser un paquet, après avoir lu ce que fait son script : `npm approve-scripts --no-allow-scripts-pin <paquet>`.
- Le refuser (cas le plus courant : scripts facultatifs, messages publicitaires) : `npm deny-scripts <paquet>`.

Cette protection demande npm 11, fourni avec Node.js 24 (CI et Docker utilisent Node.js 24). Avec un npm plus ancien, la liste est ignorée et tous les scripts s'exécutent.

## Démarrage local (sans compte Neon)

Les commandes à lancer, de `git clone` à `npm run dev`, sont regroupées dans le [Démarrage rapide](#démarrage-rapide) en haut de ce fichier. Cette section détaille ce que fait chacune.

| Étape | Ce qu'elle fait |
| --- | --- |
| `npm run db:up` | Démarre le conteneur `epilepsie_dev-postgres-1` sur `127.0.0.1:5432` avec deux bases : `epilepsie` (développement) et `epilepsie_test` (tests). Les données restent dans le volume Docker `epilepsie_dev_postgres-data`. |
| `npm run db:setup` | Applique les migrations (`prisma migrate deploy`) sur les deux bases, puis lance `npm run db:seed`. Refuse toute base qui n'est pas sur `localhost`. Relançable sans risque. |
| `npm run db:seed` | Recrée seulement les données fictives du compte de développement (crises, rendez-vous, traitements). |
| `npm run db:down` | Arrête la base ; les données sont conservées. Pour repartir de zéro : `docker compose -f compose.dev.yaml down -v`, puis `npm run db:up` et `npm run db:setup`. |

Si le port 5432 est déjà pris (un PostgreSQL installé sur la machine) : `POSTGRES_PORT=5433 npm run db:up` (PowerShell : `$env:POSTGRES_PORT=5433; npm run db:up`), puis remplacer `5432` par `5433` dans `.env` et `.env.test`.

### Pilote de base de données

Le client Prisma ([`lib/prisma.ts`](./lib/prisma.ts)) choisit son pilote selon `DATABASE_URL` ([`lib/database-driver.ts`](./lib/database-driver.ts)) : l'adaptateur Neon (WebSocket) pour un hôte en `*.neon.tech`, l'adaptateur `pg` (TCP standard) pour tout autre PostgreSQL. Le pilote Neon ne sait pas joindre un PostgreSQL classique, d'où ce choix automatique. `DATABASE_DRIVER=neon` ou `pg` force le choix si besoin.

### Emails en développement

Sans `RESEND_API_KEY` ni `EMAIL_FROM`, `npm run dev` **écrit les emails dans son terminal** au lieu de les envoyer : destinataire, objet et lien de vérification ou de réinitialisation, à copier dans le navigateur. On peut ainsi tester l'inscription avec n'importe quelle adresse fictive. Ce mode n'existe qu'avec `next dev` : en production, une configuration manquante reste une erreur. Pour recevoir de vrais emails, renseigner les deux variables Resend.

### Avec une base Neon

Copier [`.env.example`](./.env.example) en `.env`, y mettre les URL Neon (avec pooler pour `DATABASE_URL`, directe pour `DATABASE_URL_UNPOOLED`), puis `npx prisma migrate deploy`. `npm run db:setup` et `npm run db:seed` refusent volontairement une base hébergée : aucune donnée fictive n'est écrite sur Neon.

## Variables d'environnement

Créer un fichier `.env` à partir de [`.env.development.example`](./.env.development.example) (base locale, valeurs prêtes à l'emploi) ou de [`.env.example`](./.env.example) (Neon), et `.env.test` à partir de [`.env.test.example`](./.env.test.example).

| Variable | Fichier | Utilisation |
| --- | --- | --- |
| `DATABASE_URL` | `.env` | URL utilisée par l'application : base locale, ou URL Neon avec pooler. |
| `DATABASE_URL_UNPOOLED` | `.env` | URL directe, utilisée par Prisma pour les migrations et Prisma Studio (identique à `DATABASE_URL` en local). |
| `DATABASE_DRIVER` | `.env` | Facultatif : `neon` ou `pg` pour forcer le pilote. Vide, il est déduit de l'URL. |
| `BETTER_AUTH_SECRET` | `.env` | Secret aléatoire de Better Auth. |
| `BETTER_AUTH_URL` | `.env` | URL complète de l'application, par exemple `http://localhost:3000`. |
| `RESEND_API_KEY` | `.env` | Clé Resend. Sans elle, aucun email n'est envoyé : avec `npm run dev`, il est écrit dans le terminal. |
| `EMAIL_FROM` | `.env` | Expéditeur des emails, sur un domaine vérifié dans Resend. |
| `CRON_SECRET` | `.env` | Secret de la tâche planifiée des statistiques globales (32 caractères au moins, `openssl rand -hex 32`). Sans lui, la route d'actualisation refuse tout appel et les statistiques globales ne sont pas recalculées. |
| `ENABLE_DEV_LOGIN` | `.env` | `true` pour afficher la connexion de développement et les outils de test des statistiques globales sur `/statistiques-globales` (jamais actifs en production). |
| `DEV_ALLOWED_ORIGINS` | `.env` | Facultatif, développement seulement. Adresses autres que `localhost` et `127.0.0.1` depuis lesquelles ouvrir `npm run dev`, séparées par des virgules (par exemple l'IP du PC sur le réseau local pour tester sur un téléphone). |
| `DATABASE_URL_TEST` | `.env.test` | Base dédiée aux tests d'intégration et E2E : `epilepsie_test` en local, une branche Neon de test en CI. Doit être différente de `DATABASE_URL`. |

Les autres variables de `.env.example` (`NEON_*`, `AWS_*`) sont fournies par Neon et ne sont pas utilisées par le code actuel.

Générer un secret Better Auth avec Node.js :

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Ne jamais commiter `.env`, `.env.test`, une URL PostgreSQL réelle ou un secret.

## Lancer le serveur en développement

```bash
npm run dev
```

L'application est disponible à l'adresse [http://localhost:3000](http://localhost:3000) (ou `http://127.0.0.1:3000`). Ouverte depuis une autre adresse, par exemple l'adresse « Network » affichée par `npm run dev`, la page s'affiche mais aucun bouton ne réagit : Next.js bloque ses fichiers de développement pour les adresses non autorisées. Ajouter alors cette adresse dans `DEV_ALLOWED_ORIGINS` (`.env`) et relancer `npm run dev`. Le bouton « Connexion de développement » apparaît sur `/connexion` lorsque `ENABLE_DEV_LOGIN=true`. Dans ce cas, `/statistiques-globales` affiche aussi des boutons pour ajouter des utilisateurs fictifs et recalculer les statistiques tout de suite.

## Commandes disponibles

| Commande | Description |
| --- | --- |
| `npm run dev` | Lance le serveur de développement. |
| `npm run build` | Compile et génère le build de production. |
| `npm run start` | Lance le build de production. |
| `npm run lint` | Lance ESLint. |
| `npm test` | Lance les tests unitaires (Vitest). |
| `npm run test:watch` | Lance les tests unitaires en mode surveillance. |
| `npm run test:integration` | Lance les tests d'intégration sur la base `DATABASE_URL_TEST`. |
| `npm run test:e2e` | Lance les tests Playwright sur la base `DATABASE_URL_TEST`. |
| `npm install` | Installe les dépendances et génère le client Prisma. |
| `npm run db:up` / `npm run db:down` | Démarre / arrête la base PostgreSQL locale ([`compose.dev.yaml`](./compose.dev.yaml)). |
| `npm run db:setup` | Migrations sur les bases locales de développement et de test, puis données fictives. |
| `npm run db:seed` | Recrée les données fictives du compte de développement (base locale uniquement). |
| `npx prisma generate` | Régénère le client Prisma. |
| `npx prisma validate` | Vérifie le schéma Prisma. |
| `npx prisma format` | Formate le schéma Prisma. |
| `npx prisma migrate dev --name nom` | Crée et applique une migration en développement. |
| `npx prisma migrate deploy` | Applique les migrations. |
| `npx prisma migrate status` | Affiche l'état des migrations. |
| `npm run prisma:studio` | Ouvre Prisma Studio. |

Avant une livraison, exécuter au minimum :

```bash
npm run lint
npm test
npm run build
```

## Tests

| Niveau | Outil | Emplacement | Configuration |
| --- | --- | --- | --- |
| Unitaires | Vitest + Testing Library | `**/*.test.ts(x)`, à côté du code | [`vitest.config.mts`](./vitest.config.mts) |
| Intégration | Vitest + Prisma | `**/*.integration.test.ts` | [`vitest.integration.config.mts`](./vitest.integration.config.mts) |
| E2E | Playwright (Chromium) | [`e2e/`](./e2e/) | [`playwright.config.ts`](./playwright.config.ts) |

- Les tests d'intégration et E2E refusent de démarrer si `DATABASE_URL_TEST` manque ou est identique à la vraie base.
- En local, ils tournent sur la base `epilepsie_test` de [`compose.dev.yaml`](./compose.dev.yaml) (`npm run db:up` puis `npm run db:setup` pour ses migrations) ; la CI garde sa base Neon de test dédiée.
- Les tests E2E lancent Next.js sur le port `3100`, avec un seul worker, `ENABLE_DEV_LOGIN=true` et l'envoi d'emails désactivé.
- Les comptes créés pendant les tests E2E ont une adresse en `@e2e.local` et sont supprimés à la fin de la suite.

Détails : [`docs/e2e.md`](./docs/e2e.md).

## Intégration continue

Le workflow [`.github/workflows/ci.yml`](./.github/workflows/ci.yml) s'exécute sur les push et pull requests vers `main` :

1. **Vérifications** : `prisma validate`, `npm run lint`, `npm test` et `npm run build`, avec des variables factices.
2. **Tests d'intégration et E2E** : sur la base Neon de test (secret `DATABASE_URL_TEST`), une exécution à la fois. Les migrations y sont d'abord appliquées (`prisma migrate deploy`), par l'URL directe (sans `-pooler`) : à travers le pooler, le verrou de migration de Prisma peut rester bloqué. Ignoré pour les PR venant d'un fork.
3. **Audit des dépendances** : `npm audit --omit=dev`, non bloquant.

[Dependabot](./.github/dependabot.yml) propose les mises à jour de dépendances chaque lundi matin, avec des titres au format `ci: …` et les labels `dependencies` et `area: infrastructure` :

- **npm** : toutes les mises à jour mineures et correctives dans une seule PR (groupe `mineures-et-correctifs`), chaque version majeure dans sa propre PR ; la majeure de `@types/node` se change à la main, avec la version de Node ;
- **GitHub Actions** : toutes les actions dans une seule PR (groupe `actions-github`).

Les PR de Dependabot n'ont pas accès aux secrets Actions : le secret `DATABASE_URL_TEST` doit aussi exister dans **Settings → Secrets and variables → Dependabot**, sinon le job `Tests integration et e2e` échoue sur leurs PR (voir [`docs/GOUVERNANCE.md`](./docs/GOUVERNANCE.md)).

## Workflow Git

Les développements se font sur une branche d'issue créée depuis `main`, puis fusionnée dans `main` par pull request. `main` est la seule branche permanente ; elle est protégée : PR obligatoire, CI verte et validation du propriétaire. Le circuit complet est décrit dans [`CONTRIBUTING.md`](./CONTRIBUTING.md), les réglages GitHub dans [`docs/GOUVERNANCE.md`](./docs/GOUVERNANCE.md).

### Circuit d'une issue

1. Créer la branche depuis `main` à jour :

   ```bash
   git switch main
   git pull
   git switch -c <numéro>-<description-courte>
   ```

2. Committer, puis pousser la branche : `git push -u origin <numéro>-<description-courte>`.
3. Sur GitHub, ouvrir une pull request avec **base : `main`**. Le titre suit la convention de commits ; la description contient `Closes #N`.
4. Attendre que la CI soit verte, puis fusionner avec **Squash and merge** : la PR devient un seul commit sur `main`, qui porte le titre de la PR, et l'issue est fermée.
5. GitHub supprime la branche distante. En local :

   ```bash
   git switch main
   git pull
   git branch -D <numéro>-<description-courte>
   ```

   `-D` est nécessaire : après un squash, Git ne reconnaît pas la branche comme fusionnée. Vérifier avant que `git diff --stat <branche> origin/main` n'affiche rien.

## Architecture

```text
EPILEPSIE/
├─ app/                         # Routes Next.js App Router
│  ├─ api/auth/[...all]/        # Route Better Auth
│  ├─ calendrier/ rendez-vous/ mes-traitements/ statistiques/ compte/ urgence/modifier/   # Pages privées
│  ├─ urgence/ articles/ associations/ annuaire/ traitements/
│  ├─ connexion/ inscription/ mot-de-passe-oublie/ reinitialiser-mot-de-passe/
│  ├─ about/ contact/ confidentialite/ mentions-legales/
│  ├─ layout.tsx
│  ├─ page.tsx
│  └─ globals.css
├─ features/                    # Fonctionnalités métier
│  ├─ account/                  # Export et suppression du compte
│  ├─ appointments/             # Rendez-vous médicaux
│  ├─ articles/                 # Articles externes
│  ├─ auth/                     # Authentification
│  ├─ calendar/                 # Calendrier et export PDF
│  ├─ community-stats/          # Statistiques globales anonymisées
│  ├─ emergency/                # Fiche d'urgence
│  ├─ information/              # Associations, annuaire, neurologues, traitements
│  ├─ medications/              # Suivi des traitements et des prises
│  └─ stats/                    # Statistiques
├─ components/                  # Composants d'interface partagés
│  ├─ layout/                   # Navbar, Logo, UserMenu, Footer, LanguageSwitcher, ThemeToggle
│  └─ ui/                       # Système de design : Button, Card, Field, Layout, MonthCalendar, Dialog…
├─ lib/                         # Infrastructure partagée
│  ├─ prisma.ts
│  └─ email.ts
├─ prisma/                      # Schéma et migrations
├─ e2e/                         # Tests Playwright
├─ docs/                        # Documentation centralisée
├─ .agents/                     # Skills destinés aux assistants IA
├─ .github/                     # CI, Dependabot, CODEOWNERS, gabarits de PR et d'issues
├─ public/                      # Fichiers statiques
├─ app/generated/prisma/        # Client généré, ignoré par Git
├─ proxy.ts                     # Redirection des pages privées sans cookie
├─ next.config.ts               # Standalone, cacheComponents, en-têtes de sécurité
├─ prisma7.config.ts            # Configuration CLI Prisma
├─ Dockerfile
├─ compose.yaml                 # Production
├─ compose.dev.yaml             # PostgreSQL local pour le développement et les tests
├─ CONTRIBUTING.md              # Guide de contribution
├─ SECURITY.md                  # Signalement des failles
└─ CODE_OF_CONDUCT.md           # Code de conduite
```

## Rôle des dossiers

| Dossier | Utilité | Ce qu'on y place |
| --- | --- | --- |
| [`app/`](./app/) | Routes Next.js et structure de l'application. | `page.tsx`, `layout.tsx`, routes API, styles globaux et fichiers propres à l'App Router. |
| [`features/`](./features/) | Fonctionnalités métier autonomes. | Composants métier, Server Actions, types, utilitaires et tests propres à une feature. |
| [`components/`](./components/) | Composants d'interface réutilisables. | Navigation, footer et système de design (boutons, cartes, champs, mise en page, calendrier, fenêtres) partagés par toutes les routes et features. |
| [`lib/`](./lib/) | Infrastructure technique partagée. | Client Prisma, envoi d'emails et autres utilitaires techniques sans interface. |
| [`prisma/`](./prisma/) | Modèle et évolution de la base de données. | `schema.prisma` et migrations. |
| [`e2e/`](./e2e/) | Tests de bout en bout. | Parcours Playwright et utilitaires de base de test. |

### Frontières entre les dossiers

- Une route et son chargement initial vont dans [`app/`](./app/).
- Une logique métier liée à une fonctionnalité va dans [`features/`](./features/).
- Un composant utilisé dans plusieurs contextes et sans logique métier spécifique va dans [`components/`](./components/).
- Un accès technique partagé, comme la connexion à la base ou l'envoi d'emails, va dans [`lib/`](./lib/).
- La structure de la base et son historique vont dans [`prisma/`](./prisma/).

Par exemple, la page [`app/[locale]/calendrier/page.tsx`](./app/[locale]/calendrier/page.tsx) vérifie la session et charge les données. Le composant [`features/calendar/SeizureCalendar.tsx`](./features/calendar/SeizureCalendar.tsx) gère l'affichage et les interactions. Les Server Actions sont dans [`features/calendar/actions.ts`](./features/calendar/actions.ts), l'accès à la base est fourni par [`lib/prisma.ts`](./lib/prisma.ts), et les modèles sont définis dans [`prisma/schema.prisma`](./prisma/schema.prisma).

## Documentation détaillée

- [`app/README.md`](./app/README.md) — routes et App Router ;
- [`features/README.md`](./features/README.md) — organisation métier ;
- [`features/account/README.md`](./features/account/README.md) — export et suppression du compte ;
- [`features/appointments/README.md`](./features/appointments/README.md) — rendez-vous médicaux et préparation de consultation ;
- [`features/articles/README.md`](./features/articles/README.md) — articles externes ;
- [`features/auth/README.md`](./features/auth/README.md) — authentification ;
- [`features/calendar/README.md`](./features/calendar/README.md) — calendrier et export PDF ;
- [`features/emergency/README.md`](./features/emergency/README.md) — fiche d'urgence ;
- [`features/medications/README.md`](./features/medications/README.md) — suivi des traitements et des prises ;
- [`features/information/README.md`](./features/information/README.md) — associations, annuaire, carte des neurologues et traitements ;
- [`features/stats/README.md`](./features/stats/README.md) — statistiques ;
- [`features/community-stats/README.md`](./features/community-stats/README.md) — statistiques globales anonymisées, consentement et calcul quotidien ;
- [`components/README.md`](./components/README.md) — composants partagés ;
- [`lib/README.md`](./lib/README.md) — client Prisma et emails ;
- [`prisma/README.md`](./prisma/README.md) — schéma et migrations ;
- [`docs/README.md`](./docs/README.md) — index centralisé de la documentation ;
- [`docs/functions.md`](./docs/functions.md) — référence des fonctions et handlers ;
- [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) — architecture technique et flux ;
- [`docs/DATABASE.md`](./docs/DATABASE.md) — base de données, modèles et migrations ;
- [`docs/API.md`](./docs/API.md) — routes, Server Actions et échanges de données ;
- [`docs/CONVENTIONS.md`](./docs/CONVENTIONS.md) — conventions de code et de contribution ;
- [`docs/e2e.md`](./docs/e2e.md) — tests ;
- [`docs/GOUVERNANCE.md`](./docs/GOUVERNANCE.md) — protection des branches, secrets et réglages GitHub ;
- [`CONTRIBUTING.md`](./CONTRIBUTING.md), [`SECURITY.md`](./SECURITY.md), [`CODE_OF_CONDUCT.md`](./CODE_OF_CONDUCT.md) — contribution, sécurité et code de conduite ;
- [`.agents/README.md`](./.agents/README.md) — documentation destinée aux assistants IA.

## Flux applicatifs

### Visiteur

1. L'utilisateur arrive sur `/`.
2. Le calendrier affiche des données fictives provenant de `features/calendar/demo-data.ts`.
3. Les modifications du calendrier de démonstration restent en mémoire.
4. Le bouton de démarrage propose la connexion ou l'inscription.
5. La fiche d'urgence vierge, les articles et les pages d'information restent accessibles sans compte.

### Inscription et connexion

1. L'utilisateur ouvre `/inscription` et choisit « Avec un identifiant » ou « Avec un email ». `AuthForm` appelle le client Better Auth.
2. Avec un identifiant : Better Auth crée le compte avec une adresse factice générée côté serveur (jamais affichée), le compte est utilisable tout de suite et l'utilisateur arrive sur `/calendrier`. Sans email, le mot de passe ne peut pas être récupéré : un avertissement l'indique.
3. Avec un email : Better Auth crée le compte et envoie un email de vérification. Le lien confirme l'adresse et connecte l'utilisateur.
4. Ensuite, `/connexion` accepte un identifiant ou un email dans le même champ et envoie l'utilisateur vers `/calendrier`. Un compte email non vérifié reçoit un nouveau lien.
5. En cas d'oubli, `/mot-de-passe-oublie` envoie un lien valable 1 heure vers `/reinitialiser-mot-de-passe` (comptes avec email uniquement).

### Pages privées

1. [`proxy.ts`](./proxy.ts) redirige vers `/connexion` les requêtes sans cookie de session sur `/calendrier`, `/rendez-vous`, `/mes-traitements`, `/statistiques`, `/parametres/*` et `/urgence/modifier`.
2. Chaque page revérifie la session côté serveur avec `auth.api.getSession`.
3. Les données sont chargées avec un filtre `userId` issu de la session.
4. Les Server Actions revérifient la session et valident les entrées avant toute écriture.

## Prisma et base de données

Le schéma se trouve dans [`prisma/schema.prisma`](./prisma/schema.prisma). Les modèles sont :

- `Seizure` : crise enregistrée par un utilisateur ;
- `EmergencyCard` : fiche d'urgence, une au maximum par utilisateur ;
- `User`, `Session`, `Account`, `Verification` : modèles Better Auth.

Toutes les données liées à un utilisateur sont supprimées en cascade avec son compte.

Le client est généré dans `app/generated/prisma/` et utilisé via [`lib/prisma.ts`](./lib/prisma.ts). Ce dossier généré ne doit pas être modifié manuellement.

Après une modification du schéma :

```bash
npx prisma format
npx prisma validate
npx prisma migrate dev --name description_du_changement
npx prisma generate
```

Les migrations doivent être contrôlées avant d'être appliquées en production. Une commande destructive comme `prisma migrate reset` efface les données et nécessite une validation explicite.

## Authentification et sécurité

- Les secrets restent dans `.env` et ne sont jamais exposés au navigateur.
- Les sessions sont vérifiées côté serveur avant l'accès aux données personnelles ; un `userId` envoyé par le navigateur n'est jamais utilisé.
- Les modifications et suppressions de crises filtrent sur le couple `id` + `userId`.
- L'adresse email doit être vérifiée avant la première connexion.
- Les réponses de « mot de passe oublié » et d'envoi d'email ne révèlent pas si un compte existe.
- Les journaux d'emails masquent adresses et liens ; les mots de passe ne sont jamais journalisés.
- Le compte de développement est refusé en production.
- [`next.config.ts`](./next.config.ts) ajoute une CSP restrictive, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy` et `Permissions-Policy`, et retire l'en-tête `X-Powered-By`.
- Le HTML des articles externes est nettoyé avec `sanitize-html` avant affichage.
- Les données de santé doivent être protégées conformément aux exigences applicables, notamment le RGPD. Avant un usage public avec de vraies données, étudier l'hébergement HDS, les sauvegardes et la rétention.

## Docker

Le [Dockerfile](./Dockerfile) utilise un build multi-stage :

1. installation des dépendances avec `npm ci` (Node.js 24, scripts d'installation limités à la liste `allowScripts`) ;
2. génération du client Prisma et compilation Next.js avec des variables factices ;
3. exécution de l'image standalone (`node server.js`) avec un utilisateur non administrateur.

Le fichier [`.dockerignore`](./.dockerignore) exclut notamment `node_modules`, `.next`, `.git`, `.env*`, le client Prisma généré, les fichiers Markdown et les tests E2E.

### Lancer l'application en production avec Docker Compose

Depuis la racine du projet, après avoir configuré le fichier `.env` :

1. Vérifier la configuration :

   ```bash
   docker compose config
   ```

2. Récupérer les images Docker :

   ```bash
   docker compose pull
   ```

3. Construire et démarrer les services :

   ```bash
   docker compose up -d --build
   ```

4. Vérifier le fonctionnement :

   ```bash
   docker compose ps
   docker compose logs -f
   ```

L'application est disponible sur [http://localhost:3000](http://localhost:3000). [compose.yaml](./compose.yaml) charge les variables depuis `.env`, redémarre le conteneur automatiquement et vérifie son état toutes les 30 secondes. La connexion de développement est désactivée en production.

Les migrations ne sont pas appliquées par l'image : lancer `npx prisma migrate deploy` avant le déploiement.

## Déploiement Node.js / Vercel

1. Configurer les variables d'environnement de production.
2. Installer les dépendances avec `npm ci`.
3. Appliquer les migrations avec `npx prisma migrate deploy`.
4. Construire avec `npm run build`.
5. Démarrer avec `npm run start` ou utiliser la plateforme de déploiement.
6. Statistiques globales : définir `CRON_SECRET`. Sur Vercel, [`vercel.json`](./vercel.json) planifie l'actualisation chaque jour à 03:00 UTC. Ailleurs (Docker, serveur Node), planifier `curl -fsS -X POST -H "Authorization: Bearer $CRON_SECRET" https://<domaine>/api/statistiques-globales/actualiser` une fois par jour (même commande pour une relance manuelle).

## Règles de contribution

Le guide complet est [`CONTRIBUTING.md`](./CONTRIBUTING.md). Toute participation est soumise au [code de conduite](./CODE_OF_CONDUCT.md). En résumé :

- Une PR, une issue ; les PR ciblent `main`.
- Aucune donnée de santé réelle ni aucun secret dans les issues, les PR, les captures ou le code.
- Écrire l'interface, les commentaires et les messages de commit en français.
- Utiliser des noms de fichiers et de dossiers descriptifs.
- Placer la logique métier dans la feature concernée et les composants réellement partagés dans `components/`.
- Utiliser l'alias `@/` pour les imports internes.
- Ne pas modifier les fichiers générés manuellement.
- Mettre à jour le README concerné, sa copie dans `docs/` et [`docs/functions.md`](./docs/functions.md) dans le même changement que le code.
- Ajouter ou adapter les tests de la feature modifiée.
- Lancer `npm run lint`, `npm test` et `npm run build` avant de considérer une étape terminée.

Les règles de code détaillées sont dans [`docs/CONVENTIONS.md`](./docs/CONVENTIONS.md) et [`CLAUDE.md`](./CLAUDE.md).

## Limites et prochaines étapes

- Commencer le design de l'interface.
- Compléter les pages À propos et Contact, ainsi que les champs `[À COMPLÉTER]` des pages légales.
- Faire relire les fiches de traitements par un professionnel de santé pour publier `/traitements`.
- Ajouter éventuellement un export CSV.
- Étudier la conformité HDS avant l'utilisation de données médicales réelles.
- Préparer la supervision, les sauvegardes et la politique de rétention des données.

## Licence

Voir [LICENSE](./LICENSE).
