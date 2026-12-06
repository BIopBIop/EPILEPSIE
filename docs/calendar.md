# Feature Calendar

Cette feature regroupe le calendrier de suivi des crises d'épilepsie, la persistance des données personnelles (ajout, modification, suppression) et l'export PDF.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| [`SeizureCalendar.tsx`](../features/calendar/SeizureCalendar.tsx) | Client Component d'affichage et d'interaction avec le calendrier : grille [`MonthCalendar`](../components/ui/MonthCalendar.tsx) (un point coloré par crise, contour violet pour un rendez-vous), légende, détail du jour choisi, formulaire, export PDF et confirmation de suppression ([`ConfirmDialog`](../components/ui/ConfirmDialog.tsx)). |
| [`colors.ts`](../features/calendar/colors.ts) | `SEIZURE_TYPE_COLORS` : couleur de chaque type de crise (variables `--seizure-*` du thème), toujours accompagnée d'un texte (légende, nom du jour). |
| [`actions.ts`](../features/calendar/actions.ts) | Server Actions `addSeizure`, `updateSeizure` et `deleteSeizure` : session, limite de débit, puis appel de la logique métier. Renvoient un `ActionResult`. |
| [`service.ts`](../features/calendar/service.ts) | Logique métier sans Next.js ni Prisma : `createSeizure`, `editSeizure`, `removeSeizure` et le contrat `SeizureRepository`. |
| [`repository.ts`](../features/calendar/repository.ts) | Accès aux données : `listSeizures` (lecture pour les pages) et `prismaSeizureRepository`, requêtes toujours filtrées par `userId`. Seules les colonnes structurées sont lues. |
| [`schemas.ts`](../features/calendar/schemas.ts) | Schémas Zod `seizureInputSchema` et `seizureIdSchema`, partagés par le formulaire et le serveur. Calcule l'instant `occurredAt` à partir de la date, de l'heure et du fuseau saisis. |
| [`seizure.ts`](../features/calendar/seizure.ts) | `toSeizure` (valeurs stockées → `Seizure` avec date et heure locales calculées) et `byOccurrence` (tri chronologique réel). |
| [`legacy.ts`](../features/calendar/legacy.ts) | `convertLegacySeizure` : conversion des crises de l'ancien format texte, référence de la migration `20261209120000_structure_seizures`. Sans import à l'exécution. |
| [`fixtures.ts`](../features/calendar/fixtures.ts) | `fakeSeizure` : crise fictive pour les tests. |
| [`validate-date.ts`](../features/calendar/validate-date.ts) | `isValidDateKey` et `isWithinFutureLimit` : date existante, année ≥ 1900, au plus 1 jour dans le futur. |
| [`period.ts`](../features/calendar/period.ts) | `subtractMonths` : calcul des périodes d'export sans débordement de fin de mois. |
| [`types.ts`](../features/calendar/types.ts) | Types partagés `Seizure` et `CalendarAppointment` (date, heure et type d'un rendez-vous affiché dans la grille). |
| [`duration.ts`](../features/calendar/duration.ts) | Durée des crises : conversion des champs minutes/secondes (`durationFromFields`, `durationToFields`, `keepDigits`), texte affiché (`formatSeconds`, `durationLabel`), lecture des anciennes durées en texte (`parseDurationSeconds`, pour la vérification de migration uniquement). Sans import. |
| [`limits.ts`](../features/calendar/limits.ts) | Plafond de crises par utilisateur (`MAX_SEIZURES_PER_USER`) et limite de débit des écritures (`SEIZURE_WRITE_RATE_LIMIT`). |
| [`options.ts`](../features/calendar/options.ts) | Codes stables des types (`SEIZURE_TYPES`) et des déclencheurs (`SEIZURE_TRIGGERS`), identiques aux énumérations Prisma, et leurs libellés français (`SEIZURE_TYPE_LABELS`, `SEIZURE_TRIGGER_LABELS`, `seizureTypeLabel`, `triggerLabels`, `formatTriggers`, `normalizeTriggers`). |
| [`demo-data.ts`](../features/calendar/demo-data.ts) | Données fictives de la page d'accueil (heures de Paris) : crises `fakeSeizures`, rendez-vous `fakeAppointments` et point de départ `DEMO_START` (décembre 2026, 9 sélectionné). |
| [`export-pdf.ts`](../features/calendar/export-pdf.ts) | Génération du journal PDF pour le médecin (`exportSeizuresPdf`, `buildSummaryLines`, `buildTableRows`). |

## Modes d'utilisation

### Mode démo

La page d'accueil utilise le calendrier avec `mode="demo"` :

- les données initiales viennent de [`demo-data.ts`](../features/calendar/demo-data.ts), avec un rendez-vous fictif (15 décembre) ;
- le calendrier s'ouvre sur décembre 2026 avec le 9 sélectionné (`DEMO_START`, valeurs fixes pour un rendu déterministe) ;
- les ajouts, modifications et suppressions restent uniquement en mémoire ;
- aucune donnée n'est enregistrée dans la base.

### Mode personnel

La page `/calendrier` utilise `mode="personal"` :

- l'utilisateur doit être connecté (le [`proxy.ts`](../proxy.ts) vérifie le cookie, la page vérifie la session) ;
- les crises sont chargées depuis PostgreSQL, filtrées par `userId` ;
- les ajouts, modifications et suppressions passent par les Server Actions ;
- la page passe aussi ses rendez-vous (`appointments`, réduits à date, heure et type) et la date du jour (`today`) : un jour avec rendez-vous est encadré en violet s'il est à venir, en gris s'il est passé, et le détail du jour les liste avec un lien vers `/rendez-vous` ;
- l'utilisateur peut exporter ses crises en PDF.

### Affichage

Le même design sert aux deux modes. Chaque jour porte un point par crise (3 au plus), de la couleur de son type. L'information ne passe jamais par la couleur seule : le nom accessible du jour la décrit (« 9 décembre : 1 crise, 1 rendez-vous »), une légende liste les types présents dans le mois et le détail du jour écrit chaque crise en toutes lettres.

## Modèle `Seizure`

```ts
type Seizure = {
  id?: string;
  occurredAt: string;  // instant ISO 8601 en UTC
  timeZone: string;    // fuseau IANA de la saisie ("Europe/Paris")
  date: string;        // AAAA-MM-JJ, heure locale calculée à partir de occurredAt
  time: string;        // HH:MM, idem
  type: SeizureTypeCode;            // "ABSENCE", "FOCAL", "MYOCLONIC", "TONIC_CLONIC", "OTHER"
  durationSeconds: number | null;   // null : non précisée
  triggers: SeizureTriggerCode[];   // vide : aucun déclencheur identifié
  notes: string | null;             // 500 caractères au plus
};
```

La base stocke l'**instant** de la crise (`occurredAt`, `TIMESTAMPTZ`) et le **fuseau** de la saisie (`timeZone`). La date et l'heure affichées sont toujours l'heure locale vécue par l'utilisateur dans ce fuseau : une crise notée à 09:15 à Tokyo reste « à 09:15 » le bon jour, même consultée depuis Paris. Elles sont calculées par `toSeizure` ([`seizure.ts`](../features/calendar/seizure.ts)) et jamais stockées. Les tris (statistiques, PDF) utilisent l'instant réel (`byOccurrence`).

Le type et les déclencheurs sont des **codes stables** (énumérations PostgreSQL `SeizureType` et `SeizureTrigger`). Les libellés français (« Crise focale », « Manque de sommeil ») ne vivent que dans [`options.ts`](../features/calendar/options.ts) : on peut les reformuler ou les traduire sans toucher à la base. Le test [`options.test.ts`](../features/calendar/options.test.ts) échoue si les codes de `options.ts` et ceux du schéma Prisma divergent.

Le texte de la durée (« 1 min 30 s », « Non précisée ») est calculé à l'affichage par `durationLabel`.

## Fuseau horaire

- Une **nouvelle crise** est enregistrée avec le fuseau du navigateur (`currentTimeZone`, [`lib/time-zone.ts`](../lib/time-zone.ts)).
- Une **crise modifiée** garde le fuseau de sa saisie d'origine.
- Le serveur vérifie que le fuseau est un nom IANA reconnu (64 caractères au plus) et calcule l'instant avec `zonedDateTimeToInstant`, qui suit la règle de PostgreSQL aux changements d'heure : une heure inexistante (02:30 le dernier dimanche de mars à Paris) devient 03:30 ; une heure ambiguë (02:30 le dernier dimanche d'octobre) est la seconde occurrence.

## Saisie de la durée

La durée se saisit dans deux champs, **Minutes** et **Secondes**, qui n'acceptent que des chiffres :

- chaque frappe passe par `keepDigits` : lettres, espaces, virgules et signes sont retirés immédiatement (« 30 seccc » devient « 30 ») ; 4 chiffres au plus pour les minutes, 2 pour les secondes ;
- `durationFromFields` convertit les deux champs en secondes : « 0 min 30 s » → 30, « 1 min 30 s » → 90. Deux champs vides : durée non précisée (`null`). Sont refusés, avec un message : secondes au-delà de 59, durée nulle, plus de 24 h ;
- le formulaire envoie seulement `durationSeconds` (nombre entier ou `null`) ; le serveur revérifie avec `seizureInputSchema` et refuse tout ce qui n'est pas un entier de 1 à 86 400 (une chaîne, même `"30"`, est refusée) ;
- le texte affiché (« 1 min 30 s », « 2 min », « Non précisée ») est calculé à partir des secondes par `durationLabel`. Un texte envoyé par le navigateur est ignoré.

Les crises enregistrées avant le passage aux champs numériques ont eu leur `durationSeconds` rempli par la migration `20261207120000_add_seizure_duration_seconds` (voir [`prisma/README.md`](../prisma/README.md)). Leur ancien texte reste dans la colonne `duration` (champ Prisma `legacyDuration`) jusqu'à la suppression des anciennes colonnes, mais n'est plus affiché : une précision libre comme « environ » n'apparaît plus.

## Déclencheurs et notes

- Les **déclencheurs possibles** sont des cases à cocher : on peut en cocher plusieurs, ou aucun (« Aucun identifié »). Les statistiques, le PDF et le récapitulatif de consultation comptent une crise pour chacun de ses déclencheurs.
- Les **notes** sont un texte libre facultatif de 500 caractères au plus, affiché sous la crise et dans le PDF. Les espaces autour sont retirés ; une note vide est enregistrée comme `null`.

## Ajout, modification et suppression

- **Ajout** : le bouton « Noter une crise » ouvre le formulaire pour le jour sélectionné.
- **Modification** : le bouton « Modifier » d'une crise ouvre le même formulaire, pré-rempli. L'heure, le type, la durée, les déclencheurs et les notes sont modifiables ; la date ne l'est pas. Changer de jour ou de mois, ou cliquer sur « Annuler », abandonne la modification.
- **Suppression** : le bouton « Supprimer » ouvre une fenêtre de confirmation basée sur le composant partagé [`Dialog`](../components/ui/Dialog.tsx), avec « Annuler » focalisé par défaut.

## Validation et résultat des actions

La validation est décrite une seule fois, par le schéma Zod `seizureInputSchema` ([`schemas.ts`](../features/calendar/schemas.ts)) :

- date valide (`isValidDateKey`) et au plus 1 jour dans le futur (`isWithinFutureLimit`, évalué à chaque validation) ;
- heure au format `HH:MM` et fuseau IANA reconnu, d'où le serveur calcule `occurredAt` ;
- type : un code de `SEIZURE_TYPES` ; déclencheurs : une liste de codes de `SEIZURE_TRIGGERS` (dédoublonnée et rangée). Un libellé (« Absence ») est refusé ;
- `durationSeconds` nombre entier de 1 à 86 400 ou `null`, sans conversion depuis du texte ;
- notes : texte de 500 caractères au plus, ou absent ;
- champs inconnus retirés (un `userId` injecté, un ancien texte `duration` ou `trigger` sont ignorés).

`SeizureCalendar` applique le même schéma avant l'envoi pour afficher l'erreur sans aller-retour ; le serveur le réapplique toujours.

Chaque action est découpée en trois couches :

| Couche | Fichier | Rôle |
| --- | --- | --- |
| Action | [`actions.ts`](../features/calendar/actions.ts) | Session, limite de débit, conversion de toute erreur inattendue en `internal` via [`runAction`](../lib/run-action.ts). |
| Logique métier | [`service.ts`](../features/calendar/service.ts) | Validation Zod, plafond de crises, réponse `not_found`. Reçoit un dépôt : testable sans base. |
| Données | [`repository.ts`](../features/calendar/repository.ts) | Requêtes Prisma filtrées par `id` + `userId`, conversion des lignes en `Seizure`. Une modification remet à `null` les anciennes colonnes texte de la crise (voir [`prisma/README.md`](../prisma/README.md)). |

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

Le document contient un résumé (total, durée moyenne, détail par mois avec les mois vides, répartition par type et par déclencheur) puis le tableau détaillé des crises (date, heure, type, durée, déclencheurs, notes) dans l'ordre chronologique. Un message s'affiche s'il n'y a aucune crise sur la période.

## Langue

- Les libellés des types et déclencheurs sont lus dans `t.seizure` du dictionnaire ; les constantes françaises de [`options.ts`](../features/calendar/options.ts) restent la valeur par défaut (`FRENCH_SEIZURE_LABELS`) et alimentent le dictionnaire français.
- Les fonctions de libellé (`seizureTypeLabel`, `triggerLabels`, `formatTriggers`, `durationLabel`) acceptent les libellés d'une autre langue en paramètre.
- Les noms de mois et de jours du calendrier sont calculés par `Intl` (`lib/i18n/dates.ts`) : une nouvelle langue n'a rien à traduire pour eux.
- L'export PDF reçoit `i18n` : titres, colonnes, résumé, dates, avertissement et nom du fichier sont dans la langue de la page.
- Les crises restent stockées avec des codes stables (`TONIC_CLONIC`, `STRESS`) : changer de langue ne modifie aucune donnée.

## Exemple d'utilisation

```tsx
<SeizureCalendar mode="demo" />

<SeizureCalendar
  mode="personal"
  initialSeizures={seizures}
  appointments={[{ date: "2026-12-15", time: "10:30", type: "Consultation neurologique" }]}
  today="2026-12-06"
  initialYear={2026}
  initialMonth={11}
/>
```

## Tests

| Fichier | Couverture |
| --- | --- |
| [`SeizureCalendar.test.tsx`](../features/calendar/SeizureCalendar.test.tsx) | Navigation entre les mois, compteur mensuel, ajout en mode démo et personnel (codes et fuseau envoyés), déclencheurs cochés et notes, fuseau d'origine gardé à la modification, champs de durée sans lettre, 1 min 30 s envoyé comme 90, secondes > 59 refusées, affichage du message de chaque code d'erreur, validation avant envoi. |
| [`schemas.test.ts`](../features/calendar/schemas.test.ts) | Valeurs limites, champs manquants, codes hors liste ou envoyés en libellé, fuseau inconnu, notes trop longues, durée refusée si texte, décimale, nulle, négative ou au-delà de 24 h, instant calculé selon le fuseau et retrait des champs inconnus. |
| [`options.test.ts`](../features/calendar/options.test.ts) | Codes identiques aux énumérations Prisma, libellés, « Aucun identifié », dédoublonnage. |
| [`seizure.test.ts`](../features/calendar/seizure.test.ts) | Date et heure locales calculées dans le fuseau de la crise, tri par instant réel. |
| [`legacy.test.ts`](../features/calendar/legacy.test.ts) | Conversion de l'ancien format : chaque libellé, heures d'été et d'hiver, dates et heures illisibles, libellés inconnus. |
| [`service.test.ts`](../features/calendar/service.test.ts) | Logique métier avec un dépôt en mémoire : `not_found` pour la crise d'un autre utilisateur, plafond, validation. |
| [`actions.test.ts`](../features/calendar/actions.test.ts) | Codes `unauthenticated`, `invalid_input`, `not_found`, `rate_limited`, `limit_reached` et `internal` sans détail technique ni contenu médical journalisé ; `userId` imposé par la session. |
| [`actions.integration.test.ts`](../features/calendar/actions.integration.test.ts) | Isolation réelle des crises entre deux utilisateurs (`not_found`), plafond de crises, instant, fuseau, codes, déclencheurs et notes enregistrés, anciennes colonnes vides ou remises à `null`, `listSeizures` triée et filtrée, durée envoyée en texte refusée, sur la base de test. |
| [`structure-backfill.integration.test.ts`](../features/calendar/structure-backfill.integration.test.ts) | Rejoue la conversion SQL de la migration `20261209120000_structure_seizures` sur un jeu réaliste : valeurs identiques à `convertLegacySeizure`, anciennes colonnes intactes, dates et heures conservées, cas non convertis comptés, idempotence, compatibilité avec l'ancien code et script de retour arrière. |
| [`duration.test.ts`](../features/calendar/duration.test.ts) | Filtrage des chiffres, conversion minutes/secondes et messages d'erreur, pré-remplissage, texte affiché, lecture des anciennes durées en texte. |
| [`duration-backfill.integration.test.ts`](../features/calendar/duration-backfill.integration.test.ts) | Rejoue le rétro-remplissage SQL de la migration sur un jeu réaliste : valeur identique à `parseDurationSeconds` pour chaque crise, durée moyenne identique avant/après, idempotence. |
| [`validate-date.test.ts`](../features/calendar/validate-date.test.ts), [`period.test.ts`](../features/calendar/period.test.ts) | Dates invalides, tolérance de fuseau, fins de mois et années bissextiles. |
| [`export-pdf.test.ts`](../features/calendar/export-pdf.test.ts) | Résumé du PDF et lignes du tableau (libellés, déclencheurs, notes). |
| [`e2e/calendrier.spec.ts`](../e2e/calendrier.spec.ts), [`e2e/export-pdf.spec.ts`](../e2e/export-pdf.spec.ts) | Persistance (déclencheurs et notes compris), modification, suppression, isolation entre comptes et téléchargement du PDF. |
