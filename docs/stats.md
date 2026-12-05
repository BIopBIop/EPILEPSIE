# Feature Stats

Cette feature calcule et affiche les statistiques personnelles de l'utilisateur sur la page privée `/statistiques`.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| [`stats.ts`](../features/stats/stats.ts) | Fonctions de calcul pures : `computeStats` et `monthlyCounts`. La durée d'une crise (`seizureDurationSeconds`) et son affichage (`formatSeconds`) sont dans [`features/calendar/duration.ts`](../features/calendar/duration.ts). |
| [`StatsDashboard.tsx`](../features/stats/StatsDashboard.tsx) | Server Component : affiche les indicateurs et les barres de répartition. |

## Route associée

| Route | Fichier | Accès |
| --- | --- | --- |
| `/statistiques` | [`app/statistiques/page.tsx`](../app/statistiques/page.tsx) | Privé. La page vérifie la session et charge uniquement les crises de l'utilisateur connecté. |

## Indicateurs calculés

`computeStats(seizures, today)` renvoie :

- le nombre total de crises ;
- la répartition par type et par déclencheur, triée par fréquence ;
- le nombre de crises par mois sur les six derniers mois ;
- la durée moyenne, calculée seulement sur les durées connues : la colonne `durationSeconds` quand la page l'a chargée, sinon la lecture du texte pour les données de démonstration (`seizureDurationSeconds`) ;
- la date de la dernière crise et le nombre de jours écoulés depuis (les crises datées dans le futur sont ignorées).

`monthlyCounts` produit le nombre de crises par mois entre le premier et le dernier mois concernés, mois sans crise inclus. Il est aussi utilisé par l'export PDF du calendrier.

Le paramètre `today` permet des calculs déterministes dans les tests.

## Accessibilité

Les barres sont décoratives (`aria-hidden`) : la valeur et le pourcentage sont toujours écrits en texte, l'information ne passe pas par la couleur seule.

## Tests

| Fichier | Couverture |
| --- | --- |
| [`stats.test.ts`](../features/stats/stats.test.ts) | Moyenne des durées à partir de `durationSeconds`, comptages, mois sans crise, dernière crise. |
| [`e2e/en-tetes-securite.spec.ts`](../e2e/en-tetes-securite.spec.ts) | Absence de violation CSP sur la page des statistiques. |
