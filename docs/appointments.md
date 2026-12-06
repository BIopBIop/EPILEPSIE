# Feature Appointments

Cette feature gère les rendez-vous médicaux sur la page privée `/rendez-vous` : consultations, examens et hospitalisations, historique des consultations et préparation d'une consultation à partir des crises enregistrées.

Elle ne constitue pas un dispositif médical. Aucune donnée n'est transmise automatiquement à un professionnel de santé.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| [`types.ts`](../features/appointments/types.ts) | Types `Appointment` (échangé avec le navigateur, sans `userId`), `RecapSeizure` (date, heure, type et déclencheurs d'une `Seizure`) et `LocalNow`. |
| [`options.ts`](../features/appointments/options.ts) | Types de rendez-vous (`APPOINTMENT_TYPE_OPTIONS` : libellé, icône, couleur, consultation ou non) et délais de rappel (`REMINDER_OPTIONS`). |
| [`schemas.ts`](../features/appointments/schemas.ts) | Schéma Zod `appointmentInputSchema` partagé par le formulaire et le serveur, `appointmentIdSchema`, longueurs maximales `APPOINTMENT_TEXT_LIMITS`. |
| [`limits.ts`](../features/appointments/limits.ts) | Plafond de 2 000 rendez-vous par utilisateur et limite de débit des écritures (30 appels par minute). |
| [`service.ts`](../features/appointments/service.ts) | Logique métier sans Next.js ni Prisma : `createAppointment`, `editAppointment`, `removeAppointment` et le contrat `AppointmentRepository`. |
| [`repository.ts`](../features/appointments/repository.ts) | Accès Prisma filtré par l'utilisateur : `prismaAppointmentRepository`, `listAppointments`, `listAppointmentsFrom`. |
| [`actions.ts`](../features/appointments/actions.ts) | Server Actions `addAppointment`, `updateAppointment` et `deleteAppointment` : session, limite de débit, puis logique métier. Renvoient un `ActionResult`. |
| [`time.ts`](../features/appointments/time.ts) | Fuseau de référence `APP_TIME_ZONE` (`Europe/Paris`), `localNow`, `isUpcoming`, `sortKey`, `formatDate`. |
| [`recap.ts`](../features/appointments/recap.ts) | `buildConsultationRecap` : récapitulatif texte des crises depuis la dernière consultation. |
| [`AppointmentCalendar.tsx`](../features/appointments/AppointmentCalendar.tsx) | Client Component : vue mensuelle, liste « À venir », « Historique », fenêtres d'ajout, de modification, de suppression et de préparation de consultation. |
| [`AppointmentForm.tsx`](../features/appointments/AppointmentForm.tsx) | Client Component : formulaire validé avec `appointmentInputSchema` avant l'envoi. |
| [`UpcomingAppointments.tsx`](../features/appointments/UpcomingAppointments.tsx) | Encadré « Prochains rendez-vous » affiché sous le calendrier des crises (`/calendrier`). |
| [`fixtures.ts`](../features/appointments/fixtures.ts) | `fakeAppointment` : rendez-vous fictif pour les tests. |

## Routes associées

| Route | Fichier | Accès |
| --- | --- | --- |
| `/rendez-vous` | [`app/[locale]/rendez-vous/page.tsx`](../app/[locale]/rendez-vous/page.tsx) | Privé. La page vérifie la session, charge les rendez-vous et les crises (date, heure, type, déclencheurs) de l'utilisateur connecté. |
| `/calendrier` | [`app/[locale]/calendrier/page.tsx`](../app/[locale]/calendrier/page.tsx) | Affiche aussi les 3 prochains rendez-vous (tableau de bord). |

`/rendez-vous` est dans le `matcher` de [`proxy.ts`](../proxy.ts) et accessible depuis la barre de navigation et le menu utilisateur.

## Données

Modèle Prisma `Appointment` : `date` (AAAA-MM-JJ), `time` (HH:MM), `type`, `professional`, `address`, `description`, `notes`, `questions`, `observations`, `reminder`, suppression en cascade avec le compte. Les rendez-vous figurent dans l'export JSON de la page `/parametres/compte`.

Types proposés : consultation neurologique, consultation médicale, EEG, IRM, hospitalisation, urgences, autre examen médical. Chaque type a une icône et une couleur, toujours accompagnées de son libellé.

Les actions :

1. récupèrent l'utilisateur depuis la session serveur, jamais depuis le navigateur ;
2. appliquent la limite de 30 écritures par minute et par action (compteur en base, voir [`lib/rate-limit.ts`](../lib/rate-limit.ts)) ;
3. valident l'entrée avec `appointmentInputSchema` : date réelle entre 1900 et le 31 décembre dans 5 ans (les rendez-vous passés sont acceptés pour l'historique), heure HH:MM, type et rappel parmi les options, textes `trim` et limités en longueur, champs inconnus retirés ;
4. filtrent chaque modification et suppression par `id` **et** `userId` : un rendez-vous d'un autre utilisateur est traité comme introuvable (`not_found`).

Comme les autres features, elles ne lèvent jamais d'erreur vers le navigateur : `unauthenticated`, `invalid_input`, `not_found`, `rate_limited`, `limit_reached` ou `internal` (erreur journalisée sans son contenu).

## À venir et historique

Un rendez-vous est « à venir » tant que sa date et son heure ne sont pas passées dans le fuseau `Europe/Paris`. L'instant de référence est calculé une fois par le serveur (`localNow`) et transmis au composant : le rendu est identique côté serveur et navigateur. Les rendez-vous passés restent dans l'« Historique » avec leurs notes et leurs observations après consultation.

## Rappels

L'utilisateur choisit un délai de rappel (aucun, 24 heures, 48 heures ou 7 jours) enregistré dans `reminder`. **L'envoi des rappels n'est pas encore implémenté** : il demande une tâche planifiée, un mécanisme anti-doublon et la gestion du fuseau de l'utilisateur. Le formulaire l'indique. Un futur rappel ne devra contenir aucune information médicale lisible sur un écran verrouillé.

## Préparer une consultation

Le bouton « Préparer la consultation » génère, dans le navigateur, un récapitulatif modifiable (`buildConsultationRecap`) :

- période : depuis la dernière consultation (neurologique ou médicale) antérieure au rendez-vous, sinon les 3 derniers mois ; elle s'arrête à la date du rendez-vous s'il est passé, sinon à maintenant ;
- nombre de crises, 5 dernières crises, types déclarés, évolution par mois, facteurs associés (déclencheurs : une crise compte pour chacun de ses déclencheurs, « Aucun identifié » si elle n'en a pas) ;
- questions préparées par l'utilisateur.

Le texte peut être modifié puis copié. Il n'est ni enregistré ni envoyé. Les changements de traitement et prises oubliées n'y sont pas encore repris : le récapitulatif renvoie vers la page « Mes traitements » (feature `medications`).

## Langue

Le type de rendez-vous reste enregistré avec son libellé français (`Neurologue`, `IRM`…) : c'est la valeur stockée. À l'affichage, `appointmentTypeLabel(type, t.appointments.types)` le traduit ; une valeur inconnue s'affiche telle quelle. Les délais de rappel, les dates (`formatDateKey`) et le récapitulatif de consultation (`buildConsultationRecap({ …, i18n })`) suivent la langue de la page. Le récapitulatif copié est donc dans la langue choisie.

## Hors périmètre (issues séparées)

- Envoi effectif des rappels (email ou notification).
- Documents associés à un rendez-vous (stockage objet privé à choisir).
- Changements de traitement et prises oubliées dans le récapitulatif.

## Tests

| Fichier | Couverture |
| --- | --- |
| [`schemas.test.ts`](../features/appointments/schemas.test.ts) | Dates impossibles ou trop lointaines, heure, type, rappel, longueurs maximales, champs inconnus retirés. |
| [`service.test.ts`](../features/appointments/service.test.ts) | Création, modification, suppression, plafond, rendez-vous d'un autre utilisateur introuvable (dépôt en mémoire). |
| [`actions.test.ts`](../features/appointments/actions.test.ts) | Session, `userId` imposé par la session, filtres Prisma par utilisateur, limite de débit, journal sans donnée du rendez-vous. |
| [`time.test.ts`](../features/appointments/time.test.ts) | Fuseau `Europe/Paris` (heure d'hiver et d'été), séparation à venir / passé. |
| [`recap.test.ts`](../features/appointments/recap.test.ts) | Dernière consultation, période par défaut, rendez-vous passé, plusieurs déclencheurs ou aucun, absence de crise et de question. |
| [`AppointmentCalendar.test.tsx`](../features/appointments/AppointmentCalendar.test.tsx) | À venir et historique, nom accessible des jours, ajout, refus du serveur, validation, observations, suppression, récapitulatif modifiable. |
| [`actions.integration.test.ts`](../features/appointments/actions.integration.test.ts) | Isolation entre deux utilisateurs sur une vraie base de test. |
| [`e2e/rendez-vous.spec.ts`](../e2e/rendez-vous.spec.ts) | Redirection des visiteurs, ajout, persistance, encadré du calendrier, modification et suppression. |
