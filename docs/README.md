# Documentation du site

Ce dossier regroupe les copies centralisées de la documentation du projet Calendrier Épilepsie. Les README restent également dans leurs dossiers d'origine afin de conserver une documentation accessible directement depuis chaque module.

## Documentation

### Vue d'ensemble

| Document | Contenu |
| --- | --- |
| [`site.md`](./site.md) | Documentation globale : fonctionnalités, installation, variables d'environnement, tests, CI, Git, sécurité, Docker et déploiement. |
| [`ARCHITECTURE.md`](./ARCHITECTURE.md) | Architecture technique, couches et flux. |
| [`DATABASE.md`](./DATABASE.md) | Base de données, modèles et migrations. |
| [`API.md`](./API.md) | Routes, Server Actions et échanges de données. |
| [`CONVENTIONS.md`](./CONVENTIONS.md) | Conventions de code, de sécurité et de contribution. |
| [`functions.md`](./functions.md) | Référence des fonctions et handlers du site. |
| [`e2e.md`](./e2e.md) | Tests unitaires, d'intégration et E2E. |
| [`GOUVERNANCE.md`](./GOUVERNANCE.md) | Réglages GitHub du propriétaire : protection des branches, secrets, étiquettes. |
| [`idees.md`](./idees.md) | Idées de fonctionnalités à transformer en issues. |

### Contribution

| Document | Contenu |
| --- | --- |
| [`../CONTRIBUTING.md`](../CONTRIBUTING.md) | Guide de contribution : circuit des branches, installation, commandes, commits, PR. |
| [`../SECURITY.md`](../SECURITY.md) | Signalement privé des failles de sécurité. |
| [`../CODE_OF_CONDUCT.md`](../CODE_OF_CONDUCT.md) | Code de conduite. |

### Dossiers

| Document | Contenu |
| --- | --- |
| [`app.md`](./app.md) | Routes publiques et privées, protection des pages, App Router. |
| [`components.md`](./components.md) | Composants partagés : Navbar, UserMenu, Footer, LanguageSwitcher, ThemeToggle et le système de design (`components/ui`). |
| [`lib.md`](./lib.md) | Client Prisma, envoi d'emails, limites de débit, langues et thème. |
| [`i18n.md`](./i18n.md) | Système multilingue : choix de la langue, dictionnaires, dates, messages d'erreur et ajout d'une langue. |
| [`theme.md`](./theme.md) | Thème clair et sombre : choix mémorisé, script anti-flash, classes `dark:` et repères de couleurs. |
| [`prisma.md`](./prisma.md) | Schéma PostgreSQL, migrations et génération Prisma. |
| [`agents.md`](./agents.md) | Skills et instructions destinés aux assistants IA. |
| [`next.md`](./next.md) | Dossier `.next` généré par Next.js. |

### Features

| Document | Contenu |
| --- | --- |
| [`features.md`](./features.md) | Vue d'ensemble des features et de leurs dépendances. |
| [`appointments.md`](./appointments.md) | Rendez-vous médicaux : vue calendrier, historique, préférence de rappel et récapitulatif de consultation. |
| [`medications.md`](./medications.md) | Suivi des traitements : prises du jour, historique, archivage et rappels affichés dans la page. |
| [`account.md`](./account.md) | Page `/parametres/compte` : informations, nom, mot de passe, déconnexion, export JSON et suppression du compte. |
| [`articles.md`](./articles.md) | Page d'articles : sources WordPress, nettoyage du HTML et fenêtre de lecture. |
| [`auth.md`](./auth.md) | Better Auth, vérification d'email, mot de passe oublié, connexion de développement. |
| [`calendar.md`](./calendar.md) | Calendrier, Server Actions, validation des dates et export PDF. |
| [`emergency.md`](./emergency.md) | Fiche d'urgence imprimable. |
| [`information.md`](./information.md) | Associations, annuaire des centres spécialisés et traitements. |
| [`stats.md`](./stats.md) | Statistiques personnelles. |
| [`community-stats.md`](./community-stats.md) | Statistiques globales anonymisées : consentement, calcul quotidien, anonymisation, page publique. |

## Documentation canonique

Les fichiers présents dans les dossiers du projet restent les références locales :

| README local | Copie |
| --- | --- |
| [`../README.md`](../README.md) | [`site.md`](./site.md) |
| [`../app/README.md`](../app/README.md) | [`app.md`](./app.md) |
| [`../components/README.md`](../components/README.md) | [`components.md`](./components.md) |
| [`../lib/README.md`](../lib/README.md) | [`lib.md`](./lib.md) |
| [`../lib/i18n/README.md`](../lib/i18n/README.md) | [`i18n.md`](./i18n.md) |
| [`../prisma/README.md`](../prisma/README.md) | [`prisma.md`](./prisma.md) |
| [`../.agents/README.md`](../.agents/README.md) | [`agents.md`](./agents.md) |
| [`../features/README.md`](../features/README.md) | [`features.md`](./features.md) |
| [`../features/account/README.md`](../features/account/README.md) | [`account.md`](./account.md) |
| [`../features/appointments/README.md`](../features/appointments/README.md) | [`appointments.md`](./appointments.md) |
| [`../features/articles/README.md`](../features/articles/README.md) | [`articles.md`](./articles.md) |
| [`../features/medications/README.md`](../features/medications/README.md) | [`medications.md`](./medications.md) |
| [`../features/auth/README.md`](../features/auth/README.md) | [`auth.md`](./auth.md) |
| [`../features/calendar/README.md`](../features/calendar/README.md) | [`calendar.md`](./calendar.md) |
| [`../features/emergency/README.md`](../features/emergency/README.md) | [`emergency.md`](./emergency.md) |
| [`../features/information/README.md`](../features/information/README.md) | [`information.md`](./information.md) |
| [`../features/stats/README.md`](../features/stats/README.md) | [`stats.md`](./stats.md) |
| [`../features/community-stats/README.md`](../features/community-stats/README.md) | [`community-stats.md`](./community-stats.md) |

Lorsqu'un README local est modifié, mettre à jour la copie correspondante dans `docs/` pour éviter les divergences. Les liens relatifs de la copie doivent être recalculés depuis `docs/` (par exemple `./actions.ts` dans `features/calendar/README.md` devient `../features/calendar/actions.ts`).

Le fichier `next.md` est une copie documentaire du README de `.next`. Le dossier `.next` lui-même est généré, ignoré par Git et peut être supprimé à tout moment.
