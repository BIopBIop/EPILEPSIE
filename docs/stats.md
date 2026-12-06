# Feature Stats

Cette feature calcule et affiche les statistiques personnelles de l'utilisateur sur la page privée `/statistiques`.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| [`stats.ts`](../features/stats/stats.ts) | Fonctions de calcul pures : `computeStats`, `monthlyCounts`, `countByType` et `countByTrigger`. L'affichage d'une durée (`formatSeconds`) est dans [`features/calendar/duration.ts`](../features/calendar/duration.ts) et les libellés des codes dans [`features/calendar/options.ts`](../features/calendar/options.ts). |
| [`StatsDashboard.tsx`](../features/stats/StatsDashboard.tsx) | Server Component : affiche les indicateurs et les barres de répartition. |

## Route associée

| Route | Fichier | Accès |
| --- | --- | --- |
| `/statistiques` | [`app/[locale]/statistiques/page.tsx`](../app/[locale]/statistiques/page.tsx) | Privé. La page vérifie la session et charge uniquement les crises de l'utilisateur connecté. Elle affiche aussi l'invitation à contribuer aux statistiques globales tant qu'elle est sans réponse (`ConsentPrompt` de [`community-stats`](../features/community-stats/README.md)) et un lien vers `/statistiques-globales`. |

## Indicateurs calculés

`computeStats(seizures, today)` renvoie :

- le nombre total de crises ;
- la répartition par type et par déclencheur en libellés français, triée par fréquence : une crise avec plusieurs déclencheurs compte pour chacun, une crise sans déclencheur compte pour « Aucun identifié » (les pourcentages des déclencheurs peuvent donc dépasser 100 % au total) ;
- le nombre de crises par mois sur les six derniers mois, selon la date locale de chaque crise ;
- la durée moyenne, calculée seulement sur les durées connues (`durationSeconds` non `null`) ;
- la date de la dernière crise et le nombre de jours écoulés depuis (les crises datées dans le futur sont ignorées ; avec plusieurs fuseaux, la dernière est la plus récente en temps réel).

`monthlyCounts` produit le nombre de crises par mois entre le premier et le dernier mois concernés, mois sans crise inclus. Il est aussi utilisé par l'export PDF du calendrier.

Le paramètre `today` permet des calculs déterministes dans les tests.

## Langue

`computeStats(seizures, today, labels)` reçoit les libellés des types et déclencheurs (`t.seizure`), français par défaut. `StatsDashboard` est un Server Component qui lit la langue avec `getI18n()` : titres, pourcentages (`Intl.NumberFormat`) et noms de mois sont écrits dans la langue de la page.

## Accessibilité

Les barres sont décoratives (`aria-hidden`) : la valeur et le pourcentage sont toujours écrits en texte, l'information ne passe pas par la couleur seule.

## Tests

| Fichier | Couverture |
| --- | --- |
| [`stats.test.ts`](../features/stats/stats.test.ts) | Moyenne des durées à partir de `durationSeconds`, comptages par type et par déclencheur (plusieurs ou aucun), mois sans crise, dernière crise (fuseaux différents compris). |
| [`e2e/en-tetes-securite.spec.ts`](../e2e/en-tetes-securite.spec.ts) | Absence de violation CSP sur la page des statistiques. |
