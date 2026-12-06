# Feature Medications

Cette feature gère le suivi personnel des traitements médicamenteux sur la page privée `/mes-traitements` : traitements, prises du jour, historique des prises et rappels affichés dans la page.

Elle ne constitue pas un dispositif médical. Elle enregistre ce que l'utilisateur saisit et ne recommande jamais de modifier, d'interrompre ou de rattraper un traitement. Aucune donnée n'est transmise à un professionnel de santé.

La page publique `/traitements` (feature `information`) est une présentation générale des familles de traitements : elle n'a aucun lien avec ces données personnelles.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| [`types.ts`](../features/medications/types.ts) | Types `Medication`, `MedicationIntake`, `IntakeStatus` et `ScheduledDose`, échangés avec le navigateur (sans `userId`). |
| [`options.ts`](../features/medications/options.ts) | Fréquences (`FREQUENCY_OPTIONS`), unités de dose (`DOSE_UNITS`), jours de la semaine, avances de rappel (`REMINDER_OFFSET_OPTIONS`) et libellés des statuts de prise. |
| [`schemas.ts`](../features/medications/schemas.ts) | Schémas Zod partagés par le formulaire et le serveur : `medicationInputSchema`, `intakeInputSchema`, `recordIdSchema`, `normalizeDose`. |
| [`schedule.ts`](../features/medications/schedule.ts) | Calculs purs : prises prévues un jour donné (`dosesOn`), prochaines prises (`nextDoses`), rappels dus (`dueReminders`), arithmétique des dates. |
| [`format.ts`](../features/medications/format.ts) | Textes d'affichage : dose, fréquence, période, instant d'enregistrement à l'heure de Paris. |
| [`limits.ts`](../features/medications/limits.ts) | Plafonds (200 traitements, 100 000 prises), fenêtre de saisie (7 jours), durée de l'historique (30 jours) et limites de débit. |
| [`service.ts`](../features/medications/service.ts) | Logique métier sans Next.js ni Prisma et contrat `MedicationRepository`. |
| [`repository.ts`](../features/medications/repository.ts) | Accès Prisma filtré par l'utilisateur : `prismaMedicationRepository`, `listMedications`, `listIntakesFrom`, `listAllIntakes`. |
| [`actions.ts`](../features/medications/actions.ts) | Server Actions : session, limite de débit, puis logique métier. Renvoient un `ActionResult`. |
| [`MedicationTracker.tsx`](../features/medications/MedicationTracker.tsx) | Client Component de la page : rappels, prises du jour, traitements actifs et archivés, historique, fenêtres d'ajout, de modification et de suppression. |
| [`MedicationForm.tsx`](../features/medications/MedicationForm.tsx) | Client Component : formulaire validé avec `medicationInputSchema` avant l'envoi. |
| [`fixtures.ts`](../features/medications/fixtures.ts) | Traitement, prise et entrée de formulaire fictifs pour les tests. |

## Route associée

| Route | Fichier | Accès |
| --- | --- | --- |
| `/mes-traitements` | [`app/[locale]/mes-traitements/page.tsx`](../app/[locale]/mes-traitements/page.tsx) | Privé. La page vérifie la session, charge les traitements de l'utilisateur et ses prises des 30 derniers jours. |

`/mes-traitements` est dans le `matcher` de [`proxy.ts`](../proxy.ts), accessible depuis la barre de navigation (« Mes traitements ») et le menu utilisateur.

## Données

Deux modèles Prisma, supprimés en cascade avec le compte et inclus dans l'export JSON de `/parametres/compte` :

- `Medication` : nom, dose (texte normalisé, par exemple `"12.5"`) et unité, fréquence, jours de la semaine, horaires, dates de début et de fin, consignes, rappels activés et avance du rappel, date d'archivage ;
- `MedicationIntake` : prise prévue (`scheduledDate`, `scheduledTime`), statut `taken` (effectuée) ou `missed` (oubliée), instant d'enregistrement `recordedAt`. La contrainte unique `medicationId + scheduledDate + scheduledTime` garantit une seule ligne par prise prévue. Supprimer un traitement supprime ses prises.

### Fréquences

| Valeur | Libellé | Prises prévues |
| --- | --- | --- |
| `daily` | Tous les jours | Chaque jour de la période, à chaque horaire. |
| `every_other_day` | Un jour sur deux | Le jour de début, puis tous les deux jours. |
| `weekly` | Certains jours de la semaine | Les jours cochés (1 = lundi … 7 = dimanche). |
| `as_needed` | Si besoin | Aucune prise prévue ni rappel ; l'utilisateur enregistre une prise à l'heure courante. |

### Validation (`medicationInputSchema`)

- nom obligatoire (120 caractères), consignes facultatives (500 caractères) ;
- dose : nombre strictement positif, 5 chiffres et 3 décimales au maximum, virgule ou point ; `"0500"` devient `"500"`, `"12,50"` devient `"12.5"` ;
- unité et fréquence dans les listes fermées ;
- 1 à 6 horaires `HH:MM` distincts (triés), sauf pour « si besoin » ;
- au moins un jour pour « certains jours de la semaine » ;
- date de début réelle, date de fin facultative et postérieure ou égale ;
- avance du rappel : 0, 15, 30 ou 60 minutes ;
- les informations inutiles à la fréquence choisie sont vidées, les champs inconnus (`userId`, `archived`…) retirés.

## Sécurité et confidentialité

Les actions :

1. récupèrent l'utilisateur depuis la session serveur, jamais depuis le navigateur ;
2. appliquent une limite de débit par utilisateur et par action (30 écritures par minute pour les traitements, 60 pour les prises) ;
3. valident l'entrée côté serveur ;
4. filtrent chaque lecture, modification, archivage et suppression par `id` **et** `userId`. Avant d'enregistrer une prise, le serveur vérifie que le traitement appartient à l'utilisateur. Un élément d'un autre utilisateur est traité comme introuvable (`not_found`).

Elles ne lèvent jamais d'erreur vers le navigateur : `unauthenticated`, `invalid_input`, `not_found`, `rate_limited`, `limit_reached` ou `internal`. Le journal ne contient que le nom de l'action et le type de l'erreur, jamais le nom d'un médicament ni une consigne.

Suppression des données : un traitement peut être archivé (historique conservé) ou supprimé après confirmation (traitement et prises effacés). La suppression du compte efface tout en cascade.

## Prises

La section « Prises du jour » liste les prises prévues aujourd'hui (fuseau `Europe/Paris`) des traitements non archivés. Pour chacune : « Prise effectuée », « Prise oubliée », puis « Annuler » une fois renseignée. Le serveur refuse :

- une prise qui n'est pas prévue à cette date et à cet horaire ;
- une prise future ou datée de plus de 7 jours ;
- une prise sur un traitement archivé ;
- une prise « oubliée » pour un traitement « si besoin ».

Renseigner deux fois la même prise remplace le premier statut. L'heure d'une prise « si besoin » est celle du serveur au moment de l'enregistrement.

Modifier un traitement ne change pas les prises déjà enregistrées.

## Rappels

Un rappel s'affiche en haut de la page pour chaque prise du jour dont l'heure de rappel (horaire moins l'avance choisie, sans changer de jour) est atteinte et qui n'est pas encore renseignée. `dueReminders` garantit :

- aucun rappel pour un traitement archivé, « si besoin », hors de sa période ou dont les rappels sont désactivés ;
- un seul rappel par prise (clé `traitement|date|horaire`), qui disparaît dès que la prise est renseignée ;
- aucune modification du traitement ni des prises : le rappel est seulement calculé.

L'heure est recalculée chaque minute tant que la page est ouverte. Le premier rendu utilise l'instant du serveur, sans écart d'hydratation.

**Limite** : aucun email ni notification n'est envoyé hors de la page. Un envoi réel demande une tâche planifiée, un service de notification (Web Push ou email) et un contenu sans information médicale lisible sur un écran verrouillé. Le formulaire l'indique.

## Fuseau horaire

Dates et horaires sont l'heure locale du fuseau de l'application (`APP_TIME_ZONE`, `Europe/Paris`, défini dans `features/appointments/time.ts`) : une prise à 08:00 reste à 08:00 en été et en hiver. Les calculs de jours se font sur des clés `AAAA-MM-JJ` en UTC (24 h par jour), donc l'alternance « un jour sur deux » ne glisse pas au changement d'heure. L'instant de référence est toujours calculé par le serveur, jamais par le fuseau du navigateur ou de la machine.

## Langue

Les valeurs stockées ne changent pas : dose normalisée (`"12.5"`), unité en libellé français (`comprimé(s)`), fréquence et délai de rappel en codes. Les fonctions de [`format.ts`](../features/medications/format.ts) reçoivent `i18n` (français par défaut) : séparateur décimal (`12,5 mg` / `12.5 mg`), unité traduite (`doseUnitLabel`), jours de la semaine et dates par `Intl`, fréquence et période traduites.

## Hors périmètre

- Envoi de rappels hors de la page (Web Push, email).
- Fuseau horaire choisi par l'utilisateur (tout est en `Europe/Paris`).
- Saisie des prises des jours précédents depuis l'interface (le serveur accepte 7 jours, la page n'affiche que le jour courant).
- Changements de traitement et prises oubliées dans le récapitulatif de consultation des rendez-vous.

## Tests

| Fichier | Couverture |
| --- | --- |
| [`schemas.test.ts`](../features/medications/schemas.test.ts) | Dosages, horaires, fréquences, jours, dates, longueurs, champs inconnus retirés, statuts de prise. |
| [`schedule.test.ts`](../features/medications/schedule.test.ts) | Dates, prises prévues, prochaines prises, changements d'heure et de fuseau, rappels (avance, archivage, absence de doublon, aucune modification). |
| [`format.test.ts`](../features/medications/format.test.ts) | Dose, fréquence, période, instant d'enregistrement à l'heure de Paris. |
| [`service.test.ts`](../features/medications/service.test.ts) | Création, modification, archivage, suppression, prises (fenêtre, horaire, archivé, « si besoin », doublon), plafonds, éléments d'un autre utilisateur introuvables. |
| [`actions.test.ts`](../features/medications/actions.test.ts) | Session, `userId` imposé par la session, filtres Prisma par utilisateur, limite de débit, journal sans donnée du traitement. |
| [`MedicationTracker.test.tsx`](../features/medications/MedicationTracker.test.tsx) | Prises du jour, rappels, prise effectuée ou oubliée, annulation, refus du serveur, ajout validé, modification, archivage, suppression, « si besoin ». |
| [`actions.integration.test.ts`](../features/medications/actions.integration.test.ts) | Isolation entre deux utilisateurs (consultation, modification, suppression, prises), persistance sans doublon, suppression en cascade, archivage sans rappel. |
| [`e2e/traitements.spec.ts`](../e2e/traitements.spec.ts) | Redirection des visiteurs ; ajout, prise, historique, désactivation des rappels, modification, archivage et suppression, sur ordinateur et sur mobile. |
