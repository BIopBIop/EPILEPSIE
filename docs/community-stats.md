# Feature Community Stats

Cette feature produit les **statistiques globales anonymisées** de la communauté (issue #106) : le consentement des utilisateurs, le calcul quotidien, les règles d'anonymisation et la page publique `/statistiques-globales`.

Les statistiques **personnelles** (page privée `/statistiques`) restent dans [`features/stats`](../features/stats/README.md).

## Vue d'ensemble

```text
Utilisateur ──(consentement explicite)──> table StatsConsent
                                                │
Tâche planifiée quotidienne (vercel.json, 03:00 UTC)
   └─> GET /api/statistiques-globales/actualiser  (Authorization: Bearer CRON_SECRET)
         ├─ loadCommunityStatsInput : données des seuls consentants, sans identifiant
         ├─ computeCommunityStats   : agrégats + masquage des petits effectifs
         └─ saveSnapshot            : une ligne par jour dans CommunityStatsSnapshot
                                                │
Page publique /statistiques-globales  <── getLatestSnapshot (dernier instantané uniquement)
```

La page publique ne lit **jamais** les tables des utilisateurs : seulement le dernier instantané, qui ne contient que des agrégats déjà anonymisés.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| [`options.ts`](../features/community-stats/options.ts) | Constantes : seuil `MIN_USERS` (10), rétention `SNAPSHOT_RETENTION_DAYS` (30 jours), tranches d'âge (`AGE_BRACKETS`, `ageBracketAt`), périodes (`PERIODS`). Sans dépendance serveur. |
| [`medication-catalog.ts`](../features/community-stats/medication-catalog.ts) | Catalogue indicatif des antiépileptiques (DCI, noms commerciaux, famille) et `normalizeMedication` : regroupe « Keppra 500 mg » et « lévétiracétam » sous « Lévétiracétam ». |
| [`anonymize.ts`](../features/community-stats/anonymize.ts) | Règles d'anonymisation pures : `splitCells`, `protectDistribution`, `protectSeries` (masquage primaire et secondaire). |
| [`compute.ts`](../features/community-stats/compute.ts) | `computeCommunityStats` : calcul pur de l'instantané à partir des données d'entrée ; `allowedFilters` et `viewKey` décrivent les vues publiées. |
| [`types.ts`](../features/community-stats/types.ts) | Types de l'entrée du calcul (`CommunityStatsInput`) et de l'instantané publié (`CommunityStatsSnapshot`). |
| [`repository.ts`](../features/community-stats/repository.ts) | Accès Prisma (serveur) : consentement (`getStatsConsent`, `saveStatsConsent`), lecture des données consenties (`loadCommunityStatsInput`), instantanés (`saveSnapshot`, `getLatestSnapshot`). |
| [`refresh.ts`](../features/community-stats/refresh.ts) | `refreshCommunityStats` (lecture, calcul, enregistrement) et `isAuthorizedRefresh` (vérification du secret de la tâche planifiée). |
| [`schemas.ts`](../features/community-stats/schemas.ts) | `statsConsentSchema` : validation Zod du choix et de l'année de naissance. |
| [`limits.ts`](../features/community-stats/limits.ts) | `STATS_CONSENT_RATE_LIMIT` : 10 enregistrements du choix par minute et par utilisateur. |
| [`actions.ts`](../features/community-stats/actions.ts) | Server Action `saveMyStatsConsent`. |
| [`filters.ts`](../features/community-stats/filters.ts) | `parseFilters` : lit les filtres de l'URL de la page publique et refuse le croisement âge × type. |
| [`ConsentForm.tsx`](../features/community-stats/ConsentForm.tsx) | Client Component : choix Oui/Non (aucun présélectionné) et année de naissance facultative. |
| [`ConsentInfo.tsx`](../features/community-stats/ConsentInfo.tsx) | Texte expliquant ce qui est partagé, réutilisé par l'invitation et la gestion du compte. |
| [`ConsentPrompt.tsx`](../features/community-stats/ConsentPrompt.tsx) | Server Component : invitation affichée sur `/calendrier` et `/statistiques` tant que l'utilisateur n'a pas répondu. |
| [`charts.tsx`](../features/community-stats/charts.tsx) | Graphiques SVG rendus côté serveur : anneau (`DonutChart`), barres (`BarChart`), colonnes mensuelles (`MonthlyChart`), tableau trimestriel (`QuarterTable`). |
| [`dev-seed-data.ts`](../features/community-stats/dev-seed-data.ts) | Outil de développement : `buildFakeUsers` génère des utilisateurs fictifs reproductibles (graine fixe) avec crises, traitements et consentements. |
| [`dev-tools.ts`](../features/community-stats/dev-tools.ts) | Server Actions de développement : `devSeedCommunityUsers`, `devRefreshCommunityStats`, `devRemoveCommunityUsers`. |
| [`DevStatsTools.tsx`](../features/community-stats/DevStatsTools.tsx) | Client Component : les trois boutons de développement de `/statistiques-globales`. |
| [`CommunityStatsDashboard.tsx`](../features/community-stats/CommunityStatsDashboard.tsx) | Server Component : tableau de bord public (indicateurs, filtres, graphiques, méthode). |

Route HTTP associée : [`app/api/statistiques-globales/actualiser/route.ts`](../app/api/statistiques-globales/actualiser/route.ts). Tâche planifiée : [`vercel.json`](../vercel.json).

## Routes

| Route | Fichier | Accès |
| --- | --- | --- |
| `/statistiques-globales` | [`app/[locale]/statistiques-globales/page.tsx`](../app/[locale]/statistiques-globales/page.tsx) | Public. Lit le dernier instantané. Filtres dans l'URL : `periode` (`all`, `12m`, `30d`), `age` (code de tranche) ou `type` (code de type de crise). |
| `GET`/`POST /api/statistiques-globales/actualiser` | [`route.ts`](../app/api/statistiques-globales/actualiser/route.ts) | Réservé à la tâche planifiée : `Authorization: Bearer <CRON_SECRET>`. `503` sans secret configuré, `401` sans le bon secret, `500` (message générique) si le calcul échoue. |

L'invitation au consentement est affichée sur `/calendrier` et `/statistiques`, et le choix se modifie dans `/parametres/compte` (section « Statistiques globales anonymisées », ancre `#statistiques-globales`).

## Consentement

- **Facultatif et explicite** : aucune ligne `StatsConsent` = pas de réponse = aucune donnée utilisée. Le formulaire ne présélectionne ni « Oui » ni « Non ».
- **Demandé** à chaque visite de `/calendrier` et `/statistiques` tant que l'utilisateur n'a pas répondu (oui ou non). Une fois la réponse donnée, l'invitation disparaît.
- **Données utilisées si l'utilisateur accepte** : instant, fuseau, type et déclencheurs des crises ; nom des traitements en cours (non archivés et sans date de fin passée), regroupé par substance active ; année de naissance si elle est donnée. Jamais : nom, email, identifiant, notes, durées, rendez-vous, fiche d'urgence.
- **Année de naissance** et pas date de naissance : elle suffit aux tranches d'âge et réduit le risque de réidentification. Elle est effacée en cas de refus ou de retrait.
- **Retrait** à tout moment dans la gestion du compte : il s'applique au calcul suivant (sous 24 heures). Les instantanés déjà calculés ne contiennent que des agrégats et sont purgés après 30 jours.
- `saveMyStatsConsent` lit l'utilisateur dans la session serveur, applique la limite de débit, valide l'entrée (objet strict : un `userId` envoyé est refusé) et ne renvoie que `{ consented, birthYear }`.
- Le choix figure dans l'export JSON du compte (`statsConsent`) et part en cascade à la suppression du compte.

## Calcul et anonymisation

### Données d'entrée

`loadCommunityStatsInput` ne lit que les utilisateurs dont `consented = true` au moment du calcul, avec une liste blanche de champs. Un participant n'est qu'une position dans la liste : aucun identifiant n'entre dans le calcul ni dans l'instantané (« pas de copie nominative »). Les crises datées dans le futur sont ignorées.

### Règles

| Règle | Mise en œuvre |
| --- | --- |
| Seuil minimal | Toute valeur affichée concerne au moins `MIN_USERS` = **10 utilisateurs distincts** (pas 10 crises). |
| Masquage primaire | Une catégorie (type, tranche, facteur, médicament, mois) sous le seuil est masquée. |
| Masquage secondaire | Si les catégories masquées réunies restent sous le seuil, la plus petite catégorie visible est masquée avec elles, et ainsi de suite : sinon `total - catégories visibles` révélerait la valeur masquée. |
| Regroupement | Les catégories masquées sont affichées ensemble (« Autres (petits effectifs regroupés) ») seulement si elles concernent au moins 10 personnes. Le regroupement compte les crises ou les personnes distinctes : une crise associée à deux facteurs masqués n'y compte qu'une fois. |
| Moins de 10 participants | Seuls le nombre d'inscrits et le nombre de participants sont publiés. |
| Filtres | Une période et **un seul** filtre parmi la tranche d'âge et le type de crise : les croiser isolerait trop vite une personne. Une URL qui demande les deux ignore le type et le signale. |
| Vue trop petite | Une vue (période × filtre) est publiée seulement si elle concerne au moins 10 personnes. |
| Complément | La différence entre une vue et sa vue parente (même vue sans le filtre, ou sur toute la période) doit concerner 0 ou au moins 10 personnes ; sinon la vue est refusée et son option désactivée. |
| Traitements | Comptés en personnes (un médicament saisi deux fois compte une fois). Un nom non reconnu va dans « Autre traitement (non reconnu) » : le texte saisi n'est jamais publié. Le détail par médicament est masqué si l'effectif « avec traitement » n'est pas publiable. |

### Limites connues

- Des recoupements restent théoriquement possibles entre périodes (par exemple « depuis le début » moins « 12 derniers mois » pour un type donné). Ils ne donnent que des totaux d'au moins une personne anonyme, sans moyen de savoir qui. Pour aller plus loin : arrondir les valeurs (à 5 près) ou ajouter du bruit (confidentialité différentielle).
- L'âge est calculé à un an près (année de la crise - année de naissance).
- Le calcul charge en mémoire les crises des participants. Suffisant pour quelques centaines de milliers de crises ; au-delà, déplacer les agrégations en SQL.
- Le catalogue des médicaments et les familles sont indicatifs et doivent être relus par un professionnel de santé.

### Indicateurs publiés

| Bloc | Contenu | Filtrable |
| --- | --- | --- |
| Général | Inscrits, participants, crises enregistrées, crises des 30 derniers jours. | Non |
| Évolution | Crises par mois sur 12 mois (toute période). | Âge ou type |
| Types de crises | Répartition (anneau) et évolution par trimestre (4 derniers trimestres). | Période, âge |
| Tranches d'âge | Crises par tranche d'âge au moment de la crise, dont « Âge non renseigné ». | Période, type |
| Facteurs déclencheurs | Crises par facteur (une crise peut en avoir plusieurs) et évolution par trimestre. Comparaison par type de crise via le filtre de type. Avertissement : associations déclarées, pas de causalité. | Période, âge ou type |
| Traitements | Participants avec ou sans traitement en cours, par famille et par médicament. | Non (tous les participants) |

## Actualisation automatique

- **Déclenchement** : [`vercel.json`](../vercel.json) appelle `GET /api/statistiques-globales/actualiser` chaque jour à 03:00 UTC. Vercel Cron ajoute lui-même `Authorization: Bearer $CRON_SECRET`.
- **Autre hébergement** (Docker, serveur Node) : planifier le même appel, par exemple avec cron ou une GitHub Action planifiée :

  ```bash
  curl -fsS -X POST -H "Authorization: Bearer $CRON_SECRET" https://<domaine>/api/statistiques-globales/actualiser
  ```

- **Relance manuelle** en cas de problème : la même commande. Le recalcul est idempotent. En développement, le bouton « Actualiser les statistiques maintenant » fait la même chose (voir [Outils de développement](#outils-de-développement)).
- **Pas de doublon** : `CommunityStatsSnapshot.day` est unique (jour UTC) ; un second calcul le même jour remplace le premier (`upsert`).
- **Date de dernière actualisation** : `computedAt`, affichée en haut de la page.
- **Erreurs** : la route renvoie `500` avec un message générique ; le journal ne contient que le type de l'erreur, jamais de donnée. L'ancien instantané reste affiché.
- **Performance** : le calcul tourne dans la tâche planifiée, jamais pendant la navigation des utilisateurs. La page publique ne fait qu'une lecture d'une ligne.
- **Secret** : `CRON_SECRET`, 32 caractères au moins (`openssl rand -hex 32`). Sans secret configuré, la route refuse tout (`503`). Comparaison en temps constant.

## Outils de développement

Pour tester sans attendre la tâche planifiée ni réunir 10 vrais participants, `/statistiques-globales` affiche un encadré « 🛠 Outils de développement » quand la connexion de développement est active (`NODE_ENV` différent de `production` **et** `ENABLE_DEV_LOGIN=true`, le même garde-fou que [`devLogin`](../features/auth/README.md)).

| Bouton | Action | Effet |
| --- | --- | --- |
| Ajouter des utilisateurs fictifs | `devSeedCommunityUsers` | Remplace les comptes fictifs par 40 nouveaux (identifiants `dev-stats-01`…, emails `@dev-stats.invalid`, sans mot de passe donc impossibles à utiliser pour se connecter) : 36 acceptent, 2 refusent, 2 n'ont pas répondu ; 3 à 14 crises chacun sur 400 jours, traitements écrits de façons variées, trois tranches d'âge. Une seule transaction ; cliquer deux fois ne crée pas de doublon. |
| Actualiser les statistiques maintenant | `devRefreshCommunityStats` | Lance le même calcul que la tâche planifiée (`refreshCommunityStats`) et remplace l'instantané du jour. |
| Supprimer les utilisateurs fictifs | `devRemoveCommunityUsers` | Supprime les comptes dont l'identifiant commence par `dev-stats-` **et** dont l'email finit par `@dev-stats.invalid` ; leurs données partent en cascade. Actualiser ensuite pour mettre la page à jour. |

- Chaque action revérifie le garde-fou côté serveur : appelée directement, elle répond « Outils de développement désactivés. » en production ou sans `ENABLE_DEV_LOGIN=true`.
- Les données sont **entièrement fictives**. Elles sont écrites dans la base de `DATABASE_URL` : vérifier que `.env` pointe vers une base de développement, jamais vers la production.
- Sans `CRON_SECRET`, le bouton d'actualisation fonctionne quand même : il appelle directement le calcul, sans passer par la route HTTP.

## Conservation des données

| Donnée | Où | Durée |
| --- | --- | --- |
| Choix et année de naissance | `StatsConsent` | Tant que le compte existe. L'année est effacée au refus ou au retrait ; la ligne part en cascade à la suppression du compte. |
| Instantanés agrégés | `CommunityStatsSnapshot` | 30 jours (`SNAPSHOT_RETENTION_DAYS`), purgés à chaque calcul. Seul le dernier est affiché. |
| Données intermédiaires du calcul | Mémoire du serveur | Le temps du calcul, jamais enregistrées. |

## Accessibilité

- Chaque graphique a son équivalent texte : légende avec valeurs et pourcentages, valeurs écrites au-dessus des colonnes, tableau pour les évolutions trimestrielles. L'information ne passe jamais par la couleur seule.
- Les couleurs des séries (`--series-1` à `--series-8` dans [`app/globals.css`](../app/globals.css)) suivent un ordre fixe validé pour les daltonismes, avec des teintes propres au mode sombre ; une couleur suit la catégorie, pas son rang.
- Les valeurs masquées sont signalées par « — » avec un texte pour les lecteurs d'écran.
- Les filtres sont un formulaire `GET` avec des libellés associés ; une option indisponible est désactivée et porte la mention « (effectif insuffisant) ».

## Langue

- L'instantané garde un libellé français à côté de chaque code (types, déclencheurs, tranches d'âge, familles de traitement) : il n'est pas recalculé par langue.
- `CommunityStatsDashboard` reçoit `i18n` de la page et remplace ces libellés par ceux de la langue à partir des codes (`t.seizure`, `t.communityStats.ageBrackets`, `treatmentStatus`, `medicationCategories`). Les noms de substances restent ceux du catalogue (dénominations communes).
- Les graphiques (`charts.tsx`) écrivent nombres, pourcentages, mois et trimestres selon la langue (`Intl`).
- `ConsentInfo` et `ConsentPrompt` sont des Server Components (`getI18n`) ; `ConsentForm` et `DevStatsTools` utilisent `useI18n()` et traduisent les messages d'erreur des schémas.

## Tests

| Fichier | Couverture |
| --- | --- |
| [`anonymize.test.ts`](../features/community-stats/anonymize.test.ts) | Seuil, masquage secondaire, regroupement, personnes et crises distinctes, séries. |
| [`compute.test.ts`](../features/community-stats/compute.test.ts) | Totaux, 30 derniers jours, crises futures, répartitions par type, tranche d'âge, facteur et traitement, périodes, trimestres, filtres refusés (effectif, complément, croisement), absence de donnée individuelle. |
| [`options.test.ts`](../features/community-stats/options.test.ts) | Bornes de chaque tranche d'âge. |
| [`medication-catalog.test.ts`](../features/community-stats/medication-catalog.test.ts) | Normalisation des écritures et dosages, noms inconnus jamais recopiés, cohérence du catalogue. |
| [`filters.test.ts`](../features/community-stats/filters.test.ts) | Lecture de l'URL, valeurs inconnues, croisement âge × type refusé. |
| [`schemas.test.ts`](../features/community-stats/schemas.test.ts) | Validation du choix et de l'année. |
| [`actions.test.ts`](../features/community-stats/actions.test.ts) | Session obligatoire, limite de débit, `userId` injecté refusé, retrait. |
| [`refresh.test.ts`](../features/community-stats/refresh.test.ts) | Secret de la tâche planifiée, enchaînement du calcul, erreur de lecture, planification quotidienne de `vercel.json`. |
| [`route.test.ts`](../app/api/statistiques-globales/actualiser/route.test.ts) | Codes `503`, `401`, `200` et `500`, message et journal sans donnée. |
| [`ConsentForm.test.tsx`](../features/community-stats/ConsentForm.test.tsx) | Aucun choix présélectionné, accord avec année, retrait, année invalide. |
| [`CommunityStatsDashboard.test.tsx`](../features/community-stats/CommunityStatsDashboard.test.tsx) | Indicateurs, graphiques, traitements, moins de 10 participants, filtres désactivés et croisement signalé. |
| [`dev-seed-data.test.ts`](../features/community-stats/dev-seed-data.test.ts) | Données fictives reproductibles, identifiants réservés, crises passées, seuils dépassés (répartitions, tranches d'âge, traitements). |
| [`dev-tools.test.ts`](../features/community-stats/dev-tools.test.ts) | Outils refusés sans `ENABLE_DEV_LOGIN=true` et en production, suppression limitée aux comptes fictifs, génération en une transaction. |
| [`dev-tools.integration.test.ts`](../features/community-stats/dev-tools.integration.test.ts) | Base de test : génération sans doublon, recalcul immédiat sans identifiant dans l'instantané, suppression en cascade. |
| [`community-stats.integration.test.ts`](../features/community-stats/community-stats.integration.test.ts) | Base de test : consentement et retrait, lecture des seuls consentants sans identifiant ni note, instantané sans doublon, purge à 30 jours, cascade. |
| [`e2e/statistiques-globales.spec.ts`](../e2e/statistiques-globales.spec.ts) | Page publique ; invitation sur le calendrier, accord, gestion du compte, retrait ; boutons de développement (génération, recalcul, suppression). |
| [`e2e/en-tetes-securite.spec.ts`](../e2e/en-tetes-securite.spec.ts) | Absence de violation CSP sur `/statistiques-globales`. |

## Bonnes pratiques

- Toute nouvelle statistique doit passer par `protectDistribution` ou `protectSeries`, et compter des personnes distinctes pour le seuil.
- Ne jamais ajouter à l'instantané un champ individuel (identifiant, texte saisi, date précise d'une personne).
- Tout nouveau filtre doit être ajouté à `allowedFilters` (et donc soumis aux contrôles d'effectif et de complément), jamais calculé à la volée par la page.
- Ces statistiques sont descriptives : ne pas les présenter comme des résultats médicaux.
