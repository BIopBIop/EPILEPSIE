# Feature Information

Cette feature regroupe le contenu d'information statique du site : associations, annuaire des centres spécialisés, carte des neurologues en France et présentation des traitements, pour la France, la Belgique et la Suisse. Aucune donnée d'utilisateur n'est utilisée ni enregistrée ; la carte des neurologues affiche des données professionnelles publiques (voir « Neurologues nommés »).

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

### Carte des neurologues (`neurologists/`)

| Fichier | Rôle |
| --- | --- |
| [`neurologists/types.ts`](../features/information/neurologists/types.ts) | Types `Neurologist`, `PracticeSite`, `NeurologistDataset`, `NeurologistFilters` et `SortOrder`. |
| [`neurologists/regions.ts`](../features/information/neurologists/regions.ts) | Les 18 régions (`REGIONS`, `REGION_SLUGS`, codes INSEE, outre-mer) et les 101 départements (`DEPARTMENTS`) ; `departmentFromCommune` range un code commune INSEE dans son département. |
| [`neurologists/region-paths.ts`](../features/information/neurologists/region-paths.ts) | **Généré** par `npm run neurologues:carte` : tracés SVG des régions (`REGION_PATHS`), cadres des encarts d'outre-mer (`INSETS`) et dimensions. Ne pas modifier à la main. |
| [`neurologists/neurologists.json`](../features/information/neurologists/neurologists.json) | **Généré** par `npm run neurologues:importer` : date d'extraction, source et neurologues avec leurs lieux d'exercice. Un neurologue par ligne. |
| [`neurologists/data.ts`](../features/information/neurologists/data.ts) | `NEUROLOGIST_DATA` : le fichier JSON typé, lu uniquement par la page (Server Component). |
| [`neurologists/import.ts`](../features/information/neurologists/import.ts) | Fonctions pures du script d'import : colonnes lues par leur nom (`columnIndex`), lecture d'une ligne (`parseActivity`), regroupement des lieux par praticien (`groupActivities`). |
| [`neurologists/search.ts`](../features/information/neurologists/search.ts) | Filtres lus dans l'URL (`parseFilters`), recherche (`searchNeurologists`), comptage par région, pagination (`paginate`, 30 par page) et adresses (`regionHref`, `filtersHref`). |
| [`neurologists/RegionMap.tsx`](../features/information/neurologists/RegionMap.tsx) | Carte SVG : une région = un lien `?region=…` focusable, région choisie en contour épais et `aria-current`. |
| [`neurologists/RegionList.tsx`](../features/information/neurologists/RegionList.tsx) | Alternative textuelle à la carte : les 18 régions en liens avec leur nombre de neurologues. |
| [`neurologists/NeurologistFiltersForm.tsx`](../features/information/neurologists/NeurologistFiltersForm.tsx) | Formulaire GET : département, ville ou code postal, tri par nom ou par ville. |
| [`neurologists/ResultsPagination.tsx`](../features/information/neurologists/ResultsPagination.tsx) | Liens « Page précédente » / « Page suivante » qui gardent les filtres de l'URL. |
| [`neurologists/NeurologistList.tsx`](../features/information/neurologists/NeurologistList.tsx) | Liste des neurologues : nom, lieux d'exercice (raison sociale, adresse, téléphone cliquable). |
| [`neurologists/scripts/`](../features/information/neurologists/scripts/) | `import-neurologists.ts` (données) et `generate-region-paths.ts` (carte), lancés par npm. |

## Routes associées

| Route | Fichier | Contenu |
| --- | --- | --- |
| `/associations` | [`app/[locale]/associations/page.tsx`](../app/[locale]/associations/page.tsx) | Associations regroupées par pays. |
| `/annuaire` | [`app/[locale]/annuaire/page.tsx`](../app/[locale]/annuaire/page.tsx) | Annuaires officiels et centres spécialisés par pays, avec un lien vers la carte des neurologues. |
| `/annuaire/neurologues` | [`app/[locale]/annuaire/neurologues/page.tsx`](../app/[locale]/annuaire/neurologues/page.tsx) | Carte de France des neurologues en exercice par région (`?region=bretagne&departement=35&ville=rennes&tri=ville&page=2`), 30 neurologues par page. |
| `/traitements` | [`app/[locale]/traitements/page.tsx`](../app/[locale]/traitements/page.tsx) | Grandes familles de traitements. |

## Règles de contenu

- Chaque fiche renvoie vers un site officiel en HTTPS, qui reste la référence.
- `verifiedAt` indique la date de dernière vérification du lien et de la description : le mettre à jour à chaque revérification.
- `DIRECTORY` ne liste que des annuaires officiels et des centres. Les praticiens nommés n'apparaissent que sur `/annuaire/neurologues`, aux conditions ci-dessous.
- Les traitements ne contiennent ni dose ni conseil personnalisé, et au moins une source par fiche.

## Neurologues nommés : décision et limites

Jusqu'à l'issue #203, le site ne listait aucun praticien. La carte des neurologues change cette règle, dans ces limites :

- **Uniquement des données publiques de l'Annuaire Santé** (Agence du numérique en santé) : extraction en libre accès des professionnels RPPS, publiée chaque jour sur [data.gouv.fr](https://www.data.gouv.fr/datasets/annuaire-sante-extractions-des-donnees-en-libre-acces-des-professionnels-intervenant-dans-le-systeme-de-sante-rpps) sous Licence Ouverte 2.0. Aucune autre source, aucun ajout à la main.
- **Seulement la spécialité ordinale « Neurologie »** (code `SM32` de la nomenclature TRE_R38 ; attention, `SM42` est la psychiatrie). Les neuropédiatres (`SM88`) et neuropsychiatres (`SM33`) ne sont pas retenus : les ajouter à `NEUROLOGY_SPECIALTIES` demande une décision et une mise à jour des textes.
- **Un lieu = une adresse** : un même cabinet publié sous plusieurs raisons sociales (« Cabinet du Dr A », « Cabinet du Dr B ») est fusionné, sans raison sociale, pour ne pas afficher le cabinet d'un confrère.
- **Seulement les champs affichés** : identifiant RPPS (clé stable, utile pour une demande de correction), titre de docteur, nom, prénom, et pour chaque lieu d'exercice la raison sociale, l'adresse, le code postal, la commune, le département, la région et le téléphone public. Ni e-mail, ni fax, ni SIRET, ni mode d'exercice.
- **Source, licence et date d'extraction affichées** sur la page.
- **« En exercice » ne veut pas dire « disponible »** : la page le dit dans un encadré. L'Annuaire Santé n'indique ni créneaux ni acceptation de nouveaux patients ; afficher de vraies disponibilités demanderait un partenariat avec un service de prise de rendez-vous.
- **Données tenues à jour** : relancer l'import au moins une fois par trimestre (voir ci-dessous). Une fiche retirée de l'Annuaire Santé disparaît au prochain import.
- **Correction ou retrait** : un praticien corrige sa fiche auprès de son ordre (elle est alors corrigée au prochain import) ; une demande de retrait du site passe par la page Contact. Un retrait demandé doit être traité sans attendre l'import suivant, par exemple en excluant l'identifiant RPPS dans `parseActivity`.
- La page est publique et n'enregistre rien : ni la région choisie, ni la recherche. Aucun service tiers (fond de carte, tuiles) n'est chargé : la CSP est inchangée.

## Mettre à jour les neurologues

```bash
npm run neurologues:importer
```

Le script interroge l'API de data.gouv.fr, télécharge la dernière extraction `ps-libreacces-personne-activite.txt` (environ 850 Mo) et la lit en flux, sans l'écrire sur disque. La date d'extraction est la date de dernière modification de la ressource. Pour lire un fichier déjà téléchargé :

```bash
npm run neurologues:importer -- chemin/ps-libreacces-personne-activite.txt --date=AAAA-MM-JJ
```

Le script est relançable : il réécrit entièrement `neurologists.json`, trié par nom, un neurologue par ligne, pour que la différence Git montre les arrivées, départs et changements d'adresse. Il s'arrête avec un message clair si une colonne attendue disparaît de l'en-tête. Relire le nombre de neurologues affiché à la fin avant de committer.

## Carte

Les contours viennent de [france-geojson](https://github.com/gregoiredavid/france-geojson) (IGN Admin Express, Licence Ouverte). `npm run neurologues:carte` les télécharge (ou lit un fichier passé en argument), les projette, les simplifie et écrit `region-paths.ts` (environ 50 Ko). La métropole et la Corse partagent une projection ; chaque région d'outre-mer a son encart sous la carte. À relancer seulement si le découpage régional change.

Chaque région est un lien SVG : clic, `Tab` puis `Entrée`, bouton Retour et partage de l'adresse fonctionnent sans JavaScript. La région choisie a un contour épais, `aria-current="page"` et son nom en titre de la liste : elle n'est pas signalée par la couleur seule. Sur petit écran, la liste des régions sous la carte reste utilisable quand une région est trop petite pour être touchée.

## Garde-fou de relecture médicale

Tant qu'au moins un traitement a `medicalReview: null`, la page `/traitements` renvoie une 404 en production (`notFound()`). En développement, elle reste visible avec un bandeau « Aperçu de développement ».

## Langue

L'interface de ces pages (titres, introductions, pays, boutons, dates de vérification) est traduite. Les **descriptions** des associations et de l'annuaire et les **fiches traitements** restent en français : ce sont des contenus rédigés et vérifiés, et les fiches traitements attendent une relecture médicale qu'une traduction devrait aussi recevoir. Dans une autre langue, ces textes sont marqués `lang="fr"` (lecteurs d'écran) et un avertissement (`t.information.frenchOnly`) l'indique. Les libellés de type de l'annuaire sont dans `t.information.directory.kinds` (l'ancienne constante `DIRECTORY_KIND_LABELS` est supprimée). `formatDate(key, intlLocale)` affiche la date selon la langue. Sur la carte des neurologues, les noms des régions sont traduits (`t.information.neurologists.regions`) ; les noms des départements, des praticiens, des lieux et les adresses sont des noms propres affichés tels que publiés.

## Ajouter une entrée

1. Ajouter l'objet dans `associations.ts`, `directory.ts` ou `traitements.ts`, avec un `id` unique.
2. Renseigner `country` avec une valeur de `COUNTRIES` et `verifiedAt` avec la date du jour.
3. Pour un traitement, renseigner `medicalReview` seulement après une relecture réelle par un professionnel de santé.
