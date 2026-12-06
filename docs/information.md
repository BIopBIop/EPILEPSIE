# Feature Information

Cette feature regroupe le contenu d'information statique du site : associations, annuaire des centres spécialisés et présentation des traitements, pour la France, la Belgique et la Suisse. Aucune donnée personnelle n'est utilisée.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| [`types.ts`](../features/information/types.ts) | Types `Country`, `Association`, `DirectoryEntry`, `DirectoryKind`, `Treatment`, `TreatmentSource` et `MedicalReview`. |
| [`countries.ts`](../features/information/countries.ts) | Liste `COUNTRIES` des pays affichés et de leurs libellés. |
| [`associations.ts`](../features/information/associations.ts) | Données `ASSOCIATIONS`. |
| [`directory.ts`](../features/information/directory.ts) | Données `DIRECTORY` (annuaires officiels et centres hospitaliers). Les libellés des types sont dans les dictionnaires (`information.directory.kinds`). |
| [`traitements.ts`](../features/information/traitements.ts) | Données `TREATMENTS` : grandes familles de traitements, sources et relecture médicale. |
| [`format.ts`](../features/information/format.ts) | `formatDate(key, intlLocale)` : `AAAA-MM-JJ` vers la date affichée selon la langue, sans décalage de fuseau. |
| [`ResourceCard.tsx`](../features/information/ResourceCard.tsx) | Carte commune d'un site externe : catégorie facultative, nom, description (`lang="fr"`), lien vers le site (nouvel onglet annoncé) et date de vérification. |
| [`AssociationCard.tsx`](../features/information/AssociationCard.tsx) | Carte d'une association (s'appuie sur `ResourceCard`). |
| [`DirectoryCard.tsx`](../features/information/DirectoryCard.tsx) | Carte d'un annuaire ou d'un centre, avec sa catégorie (s'appuie sur `ResourceCard`). |
| [`CountrySections.tsx`](../features/information/CountrySections.tsx) | Liste générique regroupée par pays : liens d'accès rapide, puis une section par pays (`id` = code du pays) avec ses fiches en grille. Utilisée par `/associations` et `/annuaire` via `renderItem`. |
| [`TreatmentCard.tsx`](../features/information/TreatmentCard.tsx) | Carte d'un traitement avec ses sources et l'état de sa relecture. |

## Routes associées

| Route | Fichier | Contenu |
| --- | --- | --- |
| `/associations` | [`app/[locale]/associations/page.tsx`](../app/[locale]/associations/page.tsx) | Associations regroupées par pays. |
| `/annuaire` | [`app/[locale]/annuaire/page.tsx`](../app/[locale]/annuaire/page.tsx) | Annuaires officiels et centres spécialisés par pays. |
| `/traitements` | [`app/[locale]/traitements/page.tsx`](../app/[locale]/traitements/page.tsx) | Grandes familles de traitements. |

## Règles de contenu

- Chaque fiche renvoie vers un site officiel en HTTPS, qui reste la référence.
- `verifiedAt` indique la date de dernière vérification du lien et de la description : le mettre à jour à chaque revérification.
- L'annuaire ne liste jamais de praticiens nommés, seulement des annuaires officiels et des centres.
- Les traitements ne contiennent ni dose ni conseil personnalisé, et au moins une source par fiche.

## Garde-fou de relecture médicale

Tant qu'au moins un traitement a `medicalReview: null`, la page `/traitements` renvoie une 404 en production (`notFound()`). En développement, elle reste visible avec un bandeau « Aperçu de développement ».

## Langue

L'interface de ces pages (titres, introductions, pays, boutons, dates de vérification) est traduite. Les **descriptions** des associations et de l'annuaire et les **fiches traitements** restent en français : ce sont des contenus rédigés et vérifiés, et les fiches traitements attendent une relecture médicale qu'une traduction devrait aussi recevoir. Dans une autre langue, ces textes sont marqués `lang="fr"` (lecteurs d'écran) et un avertissement (`t.information.frenchOnly`) l'indique. Les libellés de type de l'annuaire sont dans `t.information.directory.kinds` (l'ancienne constante `DIRECTORY_KIND_LABELS` est supprimée). `formatDate(key, intlLocale)` affiche la date selon la langue.

## Ajouter une entrée

1. Ajouter l'objet dans `associations.ts`, `directory.ts` ou `traitements.ts`, avec un `id` unique.
2. Renseigner `country` avec une valeur de `COUNTRIES` et `verifiedAt` avec la date du jour.
3. Pour un traitement, renseigner `medicalReview` seulement après une relecture réelle par un professionnel de santé.
