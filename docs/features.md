# Dossier `features`

Le dossier `features` regroupe les fonctionnalités métier de l'application. Chaque feature rassemble ses composants, sa logique, ses types, ses tests et sa documentation afin de rester autonome et facilement maintenable.

## Arborescence

```text
features/
├─ README.md
├─ account/        # Page /parametres/compte : gestion du compte
├─ appointments/   # Page /rendez-vous : rendez-vous médicaux et préparation de consultation
├─ articles/       # Page /articles : articles WordPress externes
├─ auth/           # Better Auth, formulaires, mot de passe oublié, connexion de dev
├─ calendar/       # Calendrier des crises, Server Actions, export PDF
├─ community-stats/ # Statistiques globales anonymisées, consentement, calcul quotidien
├─ emergency/      # Fiche d'urgence imprimable
├─ information/    # Associations, annuaire, carte des neurologues et traitements
├─ medications/    # Page /mes-traitements : suivi des traitements et des prises
└─ stats/          # Statistiques personnelles
```

Le détail des fichiers est dans le README de chaque feature.

## Features disponibles

| Feature | Responsabilité | Routes | Données personnelles | Documentation |
| --- | --- | --- | --- | --- |
| `account` | Informations du compte, modification du nom, changement du mot de passe, export JSON des données, suppression définitive du compte. | `/parametres/compte` | Oui | [`account/README.md`](../features/account/README.md) |
| `appointments` | Rendez-vous médicaux : ajout/modification/suppression, types, historique, préférence de rappel, récapitulatif de consultation, encadré des prochains rendez-vous. | `/rendez-vous`, `/calendrier` | Oui | [`appointments/README.md`](../features/appointments/README.md) |
| `articles` | Agrégation d'articles publics (API WordPress), nettoyage du HTML et fenêtre de lecture. | `/articles` | Non | [`articles/README.md`](../features/articles/README.md) |
| `auth` | Inscription, connexion, vérification d'email, réinitialisation du mot de passe, session, connexion de développement. | `/connexion`, `/inscription`, `/mot-de-passe-oublie`, `/reinitialiser-mot-de-passe` | Oui | [`auth/README.md`](../features/auth/README.md) |
| `calendar` | Calendrier de démonstration et personnel, ajout/modification/suppression de crises, export PDF. | `/`, `/calendrier` | Oui | [`calendar/README.md`](../features/calendar/README.md) |
| `community-stats` | Statistiques globales anonymisées : consentement explicite, calcul quotidien (tâche planifiée), masquage des petits effectifs, page publique. | `/statistiques-globales`, `/api/statistiques-globales/actualiser` (invitation sur `/calendrier` et `/statistiques`, choix dans `/parametres/compte`) | Oui (agrégats publiés uniquement) | [`community-stats/README.md`](../features/community-stats/README.md) |
| `emergency` | Fiche d'urgence : saisie, affichage, impression, fiche vierge pour les visiteurs. | `/urgence`, `/urgence/modifier` | Oui | [`emergency/README.md`](../features/emergency/README.md) |
| `information` | Contenu statique : associations, annuaire des centres spécialisés, carte des neurologues en France (données publiques de l'Annuaire Santé) et traitements (France, Belgique, Suisse). | `/associations`, `/annuaire`, `/annuaire/neurologues`, `/traitements` | Non | [`information/README.md`](../features/information/README.md) |
| `medications` | Suivi des traitements : ajout/modification/archivage/suppression, prises du jour effectuées ou oubliées, historique, prochaines prises, rappels affichés dans la page. | `/mes-traitements` | Oui | [`medications/README.md`](../features/medications/README.md) |
| `stats` | Calcul et affichage des statistiques personnelles. | `/statistiques` | Oui | [`stats/README.md`](../features/stats/README.md) |

## Dépendances entre features

- `account` lit les types de `calendar`, `appointments`, `medications` et `emergency`, et s'appuie sur la suppression de compte configurée dans `auth`.
- `calendar` utilise `stats` (`monthlyCounts`) pour le résumé de l'export PDF.
- `stats` utilise le type `Seizure` de `calendar`.
- `community-stats` utilise les codes et libellés de `calendar/options.ts` et le fuseau de `lib/time-zone.ts` ; elle lit les tables des crises et des traitements dans son propre `repository.ts`, uniquement pour les utilisateurs ayant consenti. `account` exporte son choix de participation ; `/calendrier` et `/statistiques` affichent son invitation `ConsentPrompt`.
- `appointments` utilise `isValidDateKey` de `calendar` ; son récapitulatif lit les crises chargées par la page. `/calendrier` affiche son encadré `UpcomingAppointments`.
- `medications` utilise `isValidDateKey` de `calendar`, `isWithinYearsAhead` et le fuseau `APP_TIME_ZONE` / `localNow` de `appointments`. Elle est indépendante de la page d'information `/traitements` (`information`).
- Toutes les features privées utilisent `auth` pour vérifier la session côté serveur.

## Organisation d'une feature

Une feature peut contenir :

- des composants React propres à la fonctionnalité ;
- des modules serveur et des Server Actions ;
- des types TypeScript partagés ;
- des constantes et options d'interface ;
- des données de démonstration ou des utilitaires métier ;
- des tests unitaires (`*.test.ts(x)`) et d'intégration (`*.integration.test.ts`) placés à côté du code ;
- un `README.md` expliquant son fonctionnement.

Les composants génériques utilisés par plusieurs fonctionnalités restent dans [`../components/`](../components/). Les routes Next.js restent dans [`../app/`](../app/).

## Règles d'import

Utiliser l'alias `@/features/...` pour importer un module depuis une autre partie de l'application :

```tsx
import AuthForm from "@/features/auth/AuthForm";
import SeizureCalendar from "@/features/calendar/SeizureCalendar";
```

À l'intérieur d'une feature, conserver également des imports explicites avec l'alias `@/features/...` lorsque cela améliore la lisibilité et évite les chemins relatifs fragiles.

## Server et Client Components

- Les composants sont des Server Components par défaut.
- Ajouter `"use client"` uniquement lorsqu'un composant utilise un hook, un état local, un effet ou une API du navigateur.
- Garder les accès à Prisma, les secrets et les vérifications de session côté serveur.
- Exposer au navigateur uniquement les données nécessaires au rendu et aux interactions.

## Ajouter une nouvelle feature

1. Créer un dossier sous `features/` avec un nom descriptif en anglais et en minuscules.
2. Regrouper les composants et la logique propres à cette fonctionnalité dans ce dossier.
3. Ajouter un `README.md` local et sa copie dans [`../docs/`](./).
4. Ajouter les routes correspondantes dans [`../app/`](../app/) et, si elles sont privées, dans le `matcher` de [`../proxy.ts`](../proxy.ts).
5. Mettre à jour ce README et [`../docs/functions.md`](./functions.md).
6. Vérifier le projet avec `npm run lint`, `npm test` et `npm run build`.

## Textes et langues

Une feature n'écrit aucun texte d'interface en dur : chaque texte est une clé des dictionnaires de [`../lib/i18n/messages/`](../lib/i18n/README.md) (`fr.ts`, puis sa traduction dans `en.ts`). Les composants serveur utilisent `getI18n()`, les composants client `useI18n()`. Les schémas, services et actions gardent leurs messages d'erreur en français ; leur traduction est dans la section `errors` des dictionnaires. Les modules sans React (PDF, récapitulatifs, statistiques) reçoivent `i18n` en paramètre, avec le français par défaut.

## Sécurité

Les features `account`, `appointments`, `auth`, `calendar`, `community-stats`, `emergency`, `medications` et `stats` manipulent des données potentiellement sensibles. Toute feature qui accède à des données personnelles doit vérifier la session côté serveur, valider les entrées et limiter les requêtes à l'utilisateur connecté. Une nouvelle table liée à l'utilisateur doit aussi être ajoutée à l'export de la feature `account` et supprimée en cascade avec le compte.
