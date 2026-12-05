# Feature Calendar

Cette feature regroupe le calendrier de suivi des crises d'épilepsie, la persistance des données personnelles (ajout, modification, suppression) et l'export PDF.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| [`SeizureCalendar.tsx`](../features/calendar/SeizureCalendar.tsx) | Client Component d'affichage et d'interaction avec le calendrier. |
| [`actions.ts`](../features/calendar/actions.ts) | Server Actions `addSeizure`, `updateSeizure` et `deleteSeizure` : session, limite de débit, puis appel de la logique métier. Renvoient un `ActionResult`. |
| [`service.ts`](../features/calendar/service.ts) | Logique métier sans Next.js ni Prisma : `createSeizure`, `editSeizure`, `removeSeizure` et le contrat `SeizureRepository`. |
| [`repository.ts`](../features/calendar/repository.ts) | Accès aux données : `prismaSeizureRepository`, requêtes toujours filtrées par `userId`. |
| [`schemas.ts`](../features/calendar/schemas.ts) | Schémas Zod `seizureInputSchema` et `seizureIdSchema`, partagés par le formulaire et le serveur. |
| [`validate-date.ts`](../features/calendar/validate-date.ts) | `isValidDateKey` et `isWithinFutureLimit` : date existante, année ≥ 1900, au plus 1 jour dans le futur. |
| [`period.ts`](../features/calendar/period.ts) | `subtractMonths` : calcul des périodes d'export sans débordement de fin de mois. |
| [`types.ts`](../features/calendar/types.ts) | Type partagé `Seizure`. |
| [`duration.ts`](../features/calendar/duration.ts) | Durée des crises : conversion des champs minutes/secondes (`durationFromFields`, `durationToFields`, `keepDigits`), texte affiché (`formatSeconds`), lecture des anciennes durées en texte (`parseDurationSeconds`). Sans import, aussi utilisé par les statistiques et le script de vérification de migration. |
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
  duration: string;  // texte affiché, généré par le serveur
  durationSeconds?: number | null; // durée en secondes, absent en démo
  trigger: string;
};
```

## Saisie de la durée

La durée se saisit dans deux champs, **Minutes** et **Secondes**, qui n'acceptent que des chiffres :

- chaque frappe passe par `keepDigits` : lettres, espaces, virgules et signes sont retirés immédiatement (« 30 seccc » devient « 30 ») ; 4 chiffres au plus pour les minutes, 2 pour les secondes ;
- `durationFromFields` convertit les deux champs en secondes : « 0 min 30 s » → 30, « 1 min 30 s » → 90. Deux champs vides : durée non précisée (`null`). Sont refusés, avec un message : secondes au-delà de 59, durée nulle, plus de 24 h ;
- le formulaire envoie seulement `durationSeconds` (nombre entier ou `null`) ; le serveur revérifie avec `seizureInputSchema` et refuse tout ce qui n'est pas un entier de 1 à 86 400 (une chaîne, même `"30"`, est refusée) ;
- le serveur génère le texte `duration` affiché (« 1 min 30 s », « 2 min », « Non précisée ») avec `formatSeconds`. Un texte envoyé par le navigateur est ignoré.

Les crises enregistrées avant ce changement gardent leur texte d'origine à l'affichage ; leur `durationSeconds` a été rempli par la migration `20261207120000_add_seizure_duration_seconds` (voir [`prisma.md`](./prisma.md)). En les modifiant, les champs sont pré-remplis à partir de `durationSeconds` (`durationToFields`) et le texte est régénéré : une précision libre comme « environ » est perdue. Les données de démonstration n'ont pas `durationSeconds` : leur texte est lu par `parseDurationSeconds`.

## Ajout, modification et suppression

- **Ajout** : le bouton « Noter une crise » ouvre le formulaire pour le jour sélectionné.
- **Modification** : le bouton « Modifier » d'une crise ouvre le même formulaire, pré-rempli. L'heure, le type, la durée et le déclencheur sont modifiables ; la date ne l'est pas. Changer de jour ou de mois, ou cliquer sur « Annuler », abandonne la modification.
- **Suppression** : le bouton « Supprimer » ouvre une fenêtre de confirmation basée sur le composant partagé [`Dialog`](../components/ui/Dialog.tsx), avec « Annuler » focalisé par défaut.

## Validation et résultat des actions

La validation est décrite une seule fois, par le schéma Zod `seizureInputSchema` ([`schemas.ts`](../features/calendar/schemas.ts)) :

- date valide (`isValidDateKey`) et au plus 1 jour dans le futur (`isWithinFutureLimit`, évalué à chaque validation) ;
- heure au format `HH:MM` ;
- type et déclencheur présents dans [`options.ts`](../features/calendar/options.ts) ;
- `durationSeconds` nombre entier de 1 à 86 400 ou `null`, sans conversion depuis du texte, puis texte affiché `duration` généré par le serveur ;
- champs inconnus retirés (un `userId` injecté est ignoré).

`SeizureCalendar` applique le même schéma avant l'envoi pour afficher l'erreur sans aller-retour ; le serveur le réapplique toujours.

Chaque action est découpée en trois couches :

| Couche | Fichier | Rôle |
| --- | --- | --- |
| Action | [`actions.ts`](../features/calendar/actions.ts) | Session, limite de débit, conversion de toute erreur inattendue en `internal` via [`runAction`](../lib/run-action.ts). |
| Logique métier | [`service.ts`](../features/calendar/service.ts) | Validation Zod, plafond de crises, réponse `not_found`. Reçoit un dépôt : testable sans base. |
| Données | [`repository.ts`](../features/calendar/repository.ts) | Requêtes Prisma filtrées par `id` + `userId`. |

Toutes les actions renvoient le type unique `ActionResult` de [`lib/action-result.ts`](../lib/action-result.ts) : `{ ok: true, data }` ou `{ ok: false, error: { code, message } }`. Aucune action ne lève d'erreur vers le navigateur.

| Code | Cas |
| --- | --- |
| `unauthenticated` | Pas de session. |
| `invalid_input` | Entrée refusée par le schéma ; le message est celui du champ fautif (« Heure invalide »…). |
| `not_found` | Crise inexistante ou appartenant à un autre utilisateur (même réponse, sans détail). |
| `rate_limited` | Limite de débit atteinte. |
| `limit_reached` | Plafond de 10 000 crises atteint. |
| `internal` | Erreur inattendue (base de données…) : message générique, seul le type de l'erreur est journalisé. |

`SeizureCalendar` affiche `error.message` et garde le formulaire ouvert (ou la crise, pour une suppression refusée).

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

Une limite atteinte est renvoyée avec le code `rate_limited` ou `limit_reached` (voir le tableau des codes ci-dessus).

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
| [`SeizureCalendar.test.tsx`](../features/calendar/SeizureCalendar.test.tsx) | Navigation entre les mois, compteur mensuel, ajout en mode démo et personnel, champs de durée sans lettre, 1 min 30 s envoyé comme 90, secondes > 59 refusées, affichage du message de chaque code d'erreur, validation avant envoi. |
| [`schemas.test.ts`](../features/calendar/schemas.test.ts) | Valeurs limites, champs manquants, valeurs hors liste, durée refusée si texte, décimale, nulle, négative ou au-delà de 24 h, texte affiché généré et retrait des champs inconnus. |
| [`service.test.ts`](../features/calendar/service.test.ts) | Logique métier avec un dépôt en mémoire : `not_found` pour la crise d'un autre utilisateur, plafond, validation. |
| [`actions.test.ts`](../features/calendar/actions.test.ts) | Codes `unauthenticated`, `invalid_input`, `not_found`, `rate_limited`, `limit_reached` et `internal` sans détail technique ni contenu médical journalisé ; `userId` imposé par la session. |
| [`actions.integration.test.ts`](../features/calendar/actions.integration.test.ts) | Isolation réelle des crises entre deux utilisateurs (`not_found`), plafond de crises, durée en secondes et texte généré par le serveur, durée envoyée en texte refusée, sur la base de test. |
| [`duration.test.ts`](../features/calendar/duration.test.ts) | Filtrage des chiffres, conversion minutes/secondes et messages d'erreur, pré-remplissage, texte affiché, lecture des anciennes durées en texte. |
| [`duration-backfill.integration.test.ts`](../features/calendar/duration-backfill.integration.test.ts) | Rejoue le rétro-remplissage SQL de la migration sur un jeu réaliste : valeur identique à `parseDurationSeconds` pour chaque crise, durée moyenne identique avant/après, idempotence. |
| [`validate-date.test.ts`](../features/calendar/validate-date.test.ts), [`period.test.ts`](../features/calendar/period.test.ts) | Dates invalides, tolérance de fuseau, fins de mois et années bissextiles. |
| [`export-pdf.test.ts`](../features/calendar/export-pdf.test.ts), [`count-by.test.ts`](../features/calendar/count-by.test.ts) | Résumé du PDF et comptages. |
| [`e2e/calendrier.spec.ts`](../e2e/calendrier.spec.ts), [`e2e/export-pdf.spec.ts`](../e2e/export-pdf.spec.ts) | Persistance, modification, suppression, isolation entre comptes et téléchargement du PDF. |
