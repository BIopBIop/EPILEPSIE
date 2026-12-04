# Feature Information

Cette feature regroupe le contenu d'information statique du site : associations, annuaire des centres spécialisés et présentation des traitements, pour la France, la Belgique et la Suisse. Aucune donnée personnelle n'est utilisée.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| [`types.ts`](../features/information/types.ts) | Types `Country`, `Association`, `DirectoryEntry`, `DirectoryKind`, `Treatment`, `TreatmentSource` et `MedicalReview`. |
| [`countries.ts`](../features/information/countries.ts) | Liste `COUNTRIES` des pays affichés et de leurs libellés. |
| [`associations.ts`](../features/information/associations.ts) | Données `ASSOCIATIONS`. |
| [`directory.ts`](../features/information/directory.ts) | Données `DIRECTORY` (annuaires officiels et centres hospitaliers) et libellés `DIRECTORY_KIND_LABELS`. |
| [`traitements.ts`](../features/information/traitements.ts) | Données `TREATMENTS` : grandes familles de traitements, sources et relecture médicale. |
| [`format.ts`](../features/information/format.ts) | `formatDate` : `AAAA-MM-JJ` vers `JJ/MM/AAAA` sans décalage de fuseau. |
| [`AssociationCard.tsx`](../features/information/AssociationCard.tsx) | Carte d'une association. |
| [`DirectoryCard.tsx`](../features/information/DirectoryCard.tsx) | Carte d'un annuaire ou d'un centre. |
| [`TreatmentCard.tsx`](../features/information/TreatmentCard.tsx) | Carte d'un traitement avec ses sources et l'état de sa relecture. |
| [`centres.ts`](../features/information/centres.ts), [`InformationCard.tsx`](../features/information/InformationCard.tsx) | Fichiers vides, non utilisés pour l'instant. |

## Routes associées

| Route | Fichier | Contenu |
| --- | --- | --- |
| `/associations` | [`app/associations/page.tsx`](../app/associations/page.tsx) | Associations regroupées par pays. |
| `/annuaire` | [`app/annuaire/page.tsx`](../app/annuaire/page.tsx) | Annuaires officiels et centres spécialisés par pays. |
| `/traitements` | [`app/traitements/page.tsx`](../app/traitements/page.tsx) | Grandes familles de traitements. |

## Règles de contenu

- Chaque fiche renvoie vers un site officiel en HTTPS, qui reste la référence.
- `verifiedAt` indique la date de dernière vérification du lien et de la description : le mettre à jour à chaque revérification.
- L'annuaire ne liste jamais de praticiens nommés, seulement des annuaires officiels et des centres.
- Les traitements ne contiennent ni dose ni conseil personnalisé, et au moins une source par fiche.

## Garde-fou de relecture médicale

Tant qu'au moins un traitement a `medicalReview: null`, la page `/traitements` renvoie une 404 en production (`notFound()`). En développement, elle reste visible avec un bandeau « Aperçu de développement ».

## Ajouter une entrée

1. Ajouter l'objet dans `associations.ts`, `directory.ts` ou `traitements.ts`, avec un `id` unique.
2. Renseigner `country` avec une valeur de `COUNTRIES` et `verifiedAt` avec la date du jour.
3. Pour un traitement, renseigner `medicalReview` seulement après une relecture réelle par un professionnel de santé.
