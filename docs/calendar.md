# Feature Calendar

Cette feature regroupe le calendrier de suivi des crises d'épilepsie, la persistance des données personnelles (ajout, modification, suppression) et l'export PDF.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| [`SeizureCalendar.tsx`](../features/calendar/SeizureCalendar.tsx) | Client Component d'affichage et d'interaction avec le calendrier. |
| [`actions.ts`](../features/calendar/actions.ts) | Server Actions `addSeizure`, `updateSeizure` et `deleteSeizure`. |
| [`validate-date.ts`](../features/calendar/validate-date.ts) | `isValidDateKey` et `assertValidSeizureDate` : date existante, année ≥ 1900, au plus 1 jour dans le futur. |
| [`period.ts`](../features/calendar/period.ts) | `subtractMonths` : calcul des périodes d'export sans débordement de fin de mois. |
| [`types.ts`](../features/calendar/types.ts) | Type partagé `Seizure` et résultat des actions d'écriture `SeizureActionResult`. |
| [`limits.ts`](../features/calendar/limits.ts) | Plafond de crises par utilisateur (`MAX_SEIZURES_PER_USER`) et limite de débit des écritures (`SEIZURE_WRITE_RATE_LIMIT`). |
| [`options.ts`](../features/calendar/options.ts) | Types de crises (`SEIZURE_TYPES`) et déclencheurs (`SEIZURE_TRIGGERS`) proposés et acceptés. |
| [`demo-data.ts`](../features/calendar/demo-data.ts) | Données fictives utilisées sur la page d'accueil. |
| [`export-pdf.ts`](../features/calendar/export-pdf.ts) | Génération du journal PDF pour le médecin (`exportSeizuresPdf`, `buildSummaryLines`, `countBy`). |

## Modes d'utilisation

### Mode démo

La page d'accueil utilise le calendrier avec `mode="demo"` :

- les données initiales viennent de [`demo-data.ts`](../features/calendar/demo-data.ts) ;
- le calendrier s'ouvre sur novembre 2026 (valeurs fixes pour un rendu déterministe) ;
- les ajouts, modifications et suppressions restent uniquement en mémoire ;
- aucune donnée n'est enregistrée dans la base.

### Mode personnel

La page `/calendrier` utilise `mode="personal"` :

- l'utilisateur doit être connecté (le [`proxy.ts`](../proxy.ts) vérifie le cookie, la page vérifie la session) ;
- les crises sont chargées depuis PostgreSQL, filtrées par `userId` ;
- les ajouts, modifications et suppressions passent par les Server Actions ;
- l'utilisateur peut exporter ses crises en PDF.

## Modèle `Seizure`

```ts
type Seizure = {
  id?: string;
  date: string;     // AAAA-MM-JJ
  time: string;     // HH:MM
  type: string;
  duration: string;
  trigger: string;
};
```

## Ajout, modification et suppression

- **Ajout** : le bouton « Noter une crise » ouvre le formulaire pour le jour sélectionné.
- **Modification** : le bouton « Modifier » d'une crise ouvre le même formulaire, pré-rempli. L'heure, le type, la durée et le déclencheur sont modifiables ; la date ne l'est pas. Changer de jour ou de mois, ou cliquer sur « Annuler », abandonne la modification.
- **Suppression** : le bouton « Supprimer » ouvre une fenêtre de confirmation basée sur le composant partagé [`Dialog`](../components/ui/Dialog.tsx), avec « Annuler » focalisé par défaut.

La validation est centralisée dans `validateInput` (`actions.ts`) et partagée par l'ajout et la modification :

- date valide via `assertValidSeizureDate` ;
- heure au format `HH:MM` ;
- type et déclencheur présents dans [`options.ts`](../features/calendar/options.ts) ;
- durée tronquée à 50 caractères, « Non précisée » si vide.

## Sécurité des données

Les données de santé sont sensibles. Les Server Actions doivent toujours :

1. vérifier la session utilisateur côté serveur ;
2. valider les valeurs reçues ;
3. filtrer les requêtes par `userId` ;
4. ne jamais accepter un `userId` fourni par le navigateur.

La modification et la suppression utilisent le couple `id` + `userId` afin d'empêcher d'agir sur une crise appartenant à un autre compte.

## Limites

Définies dans [`limits.ts`](../features/calendar/limits.ts), vérifiées côté serveur et détaillées dans [`docs/API.md`](./API.md#limites-de-débit-et-de-volume) :

- **10 000 crises au maximum par utilisateur** : `addSeizure` compte les crises avant l'ajout ;
- **30 appels par minute** pour `addSeizure`, et 30 pour `updateSeizure` (compteurs séparés), par utilisateur. Le compteur est stocké en base par [`lib/rate-limit.ts`](../lib/rate-limit.ts) pour être partagé entre les instances serverless.

Une limite atteinte n'est pas levée comme une erreur : l'action renvoie `{ ok: false, error }`, car Next.js masque le message des erreurs levées en production. `SeizureCalendar` affiche ce message et garde le formulaire ouvert. Une entrée invalide continue de lever une erreur.

## Export PDF

L'export (jsPDF et jspdf-autotable) est chargé dynamiquement uniquement lorsque l'utilisateur clique sur le bouton. Les périodes disponibles sont :

- le mois affiché ;
- les trois derniers mois ;
- les six derniers mois ;
- toutes les crises.

Le document contient un résumé (total, durée moyenne, détail par mois avec les mois vides, répartition par type et par déclencheur) puis le détail des crises. Un message s'affiche s'il n'y a aucune crise sur la période.

## Exemple d'utilisation

```tsx
<SeizureCalendar mode="demo" />

<SeizureCalendar
  mode="personal"
  initialSeizures={seizures}
  initialYear={2026}
  initialMonth={10}
/>
```

## Tests

| Fichier | Couverture |
| --- | --- |
| [`SeizureCalendar.test.tsx`](../features/calendar/SeizureCalendar.test.tsx) | Navigation entre les mois, compteur mensuel, ajout en mode démo et personnel. |
| [`actions.test.ts`](../features/calendar/actions.test.ts) | Session obligatoire, normalisation de la durée, `userId` imposé par la session, plafond de crises et limite de débit par minute. |
| [`actions.integration.test.ts`](../features/calendar/actions.integration.test.ts) | Isolation réelle des crises entre deux utilisateurs et plafond de crises sur la base de test. |
| [`validate-date.test.ts`](../features/calendar/validate-date.test.ts), [`period.test.ts`](../features/calendar/period.test.ts) | Dates invalides, tolérance de fuseau, fins de mois et années bissextiles. |
| [`export-pdf.test.ts`](../features/calendar/export-pdf.test.ts), [`count-by.test.ts`](../features/calendar/count-by.test.ts) | Résumé du PDF et comptages. |
| [`e2e/calendrier.spec.ts`](../e2e/calendrier.spec.ts), [`e2e/export-pdf.spec.ts`](../e2e/export-pdf.spec.ts) | Persistance, modification, suppression, isolation entre comptes et téléchargement du PDF. |
