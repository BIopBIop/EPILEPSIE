# API et échanges de données

## Route Better Auth

| Route | Méthodes | Rôle |
| --- | --- | --- |
| `/api/auth/[...all]` | `GET`, `POST` | Route catch-all gérée par Better Auth. |

Les handlers sont créés avec `toNextJsHandler(auth)` dans [`../app/api/auth/[...all]/route.ts`](../app/api/auth/[...all]/route.ts). Ils gèrent les opérations d'inscription, de connexion, de session et de déconnexion.

Routes utilisées par [`AuthForm`](../features/auth/AuthForm.tsx) :

| Route | Utilisation |
| --- | --- |
| `POST /api/auth/sign-up/email` | Inscription. Avec un email : compte à vérifier. Avec `username` et `email: ""` : le hook `before` de [`auth.ts`](../features/auth/auth.ts) ajoute une adresse factice `@no-email.invalid` et le compte est vérifié d'office. Une adresse factice envoyée par le navigateur est refusée (400). |
| `POST /api/auth/sign-in/email` | Connexion avec un email (`403` si l'adresse n'est pas vérifiée). |
| `POST /api/auth/sign-in/username` | Connexion avec un identifiant, sans tenir compte des majuscules (`401` générique en cas d'échec). |
| `POST /api/auth/is-username-available` | `{ available: boolean }` : vérification en direct d'un identifiant à l'inscription. |
| `POST /api/auth/change-email` | Appelée par la Server Action `addMyEmail` : envoie un lien à la nouvelle adresse. Réservée aux comptes sans email (`403` sinon). L'adresse est enregistrée par `GET /api/auth/verify-email` au clic sur le lien. |

## Résultat commun des Server Actions

Les actions du calendrier et de la fiche d'urgence renvoient toutes le type `ActionResult` de [`../lib/action-result.ts`](../lib/action-result.ts) et ne lèvent jamais d'erreur vers le navigateur :

```ts
type ActionResult<T = null> =
  | { ok: true; data: T }
  | { ok: false; error: { code: ActionErrorCode; message: string } };
```

| Code | Cas | Message |
| --- | --- | --- |
| `unauthenticated` | Pas de session serveur. | « Ta session a expiré… » |
| `invalid_input` | Entrée refusée par le schéma Zod. | Message du champ fautif, en français. |
| `not_found` | Crise inexistante ou appartenant à un autre utilisateur. | Identique dans les deux cas, sans détail. |
| `rate_limited` | Limite de débit atteinte. | « Trop de demandes en peu de temps… » |
| `limit_reached` | Plafond de 10 000 crises atteint. | « Limite de 10 000 crises atteinte… » |
| `internal` | Erreur inattendue (Prisma, réseau, bug). | Générique ; seuls le nom de l'action et le type de l'erreur sont journalisés. |

Chaque action suit le même découpage : **action** (`actions.ts` : session, limite de débit, [`runAction`](../lib/run-action.ts)), **logique métier** (`service.ts` : validation Zod et règles, testable sans base) et **données** (`repository.ts` : Prisma, filtre `userId`). Les schémas Zod (`schemas.ts`) sont partagés avec les formulaires, qui les appliquent avant l'envoi ; le serveur les réapplique toujours.

## Server Actions du calendrier

Les actions suivantes ne sont pas des endpoints REST publics. Elles sont appelées depuis le composant client via le mécanisme Server Actions de Next.js.

### `addSeizure`

Fichier : [`../features/calendar/actions.ts`](../features/calendar/actions.ts)

Entrée (schéma `seizureInputSchema` de [`../features/calendar/schemas.ts`](../features/calendar/schemas.ts)) :

```ts
{
  date: string;            // AAAA-MM-JJ, heure locale de la saisie
  time: string;            // HH:MM
  timeZone: string;        // fuseau IANA de la saisie ("Europe/Paris")
  type: SeizureTypeCode;   // code stable : "ABSENCE", "FOCAL", "MYOCLONIC", "TONIC_CLONIC", "OTHER"
  durationSeconds: number | null; // entier de 1 à 86 400, ou null si non précisée
  triggers: SeizureTriggerCode[]; // codes "FATIGUE", "SLEEP_DEPRIVATION", "STRESS", "MISSED_MEDICATION", "OTHER" ; vide : aucun
  notes?: string | null;   // 500 caractères au plus
}
```

Le serveur calcule l'instant de la crise (`occurredAt`) à partir de `date`, `time` et `timeZone`. Les libellés français (« Absence ») sont refusés : seuls les codes sont acceptés. Aucun texte de durée n'est accepté : `durationSeconds` doit être un vrai nombre entier (`"30"` ou `"30 sec"` sont refusés avec `invalid_input`).

Sortie : `ActionResult<Seizure>`.

Comportement :

1. vérifie la session (`unauthenticated`) ;
2. applique la limite de débit de 30 appels par minute (`rate_limited`) ;
3. valide l'entrée avec `seizureInputSchema` (`invalid_input`) : date `AAAA-MM-JJ` existante et au plus 1 jour dans le futur, heure `HH:MM`, fuseau IANA reconnu, type et déclencheurs parmi les codes autorisés, `durationSeconds` entier de 1 s à 24 h ou `null`, notes de 500 caractères au plus, puis calcul de `occurredAt` ;
4. refuse l'ajout si l'utilisateur a déjà 10 000 crises (`limit_reached`) ;
5. associe la crise à l'utilisateur connecté ;
6. renvoie la crise créée dans `data`.

### `updateSeizure`

Entrée : `id: string` et le même objet que `addSeizure`. Sortie : `ActionResult<Seizure>`.

L'action vérifie la session, applique sa propre limite de débit (30 appels par minute, compteur distinct de celui de l'ajout), valide les champs puis modifie uniquement la crise dont l'`id` et le `userId` correspondent. Si aucune crise ne correspond, elle renvoie `not_found` : l'erreur Prisma `P2025` n'atteint jamais le navigateur.

### `deleteSeizure`

Entrée : `id: string`. Sortie : `ActionResult` (`data: null`).

L'action vérifie la session puis supprime uniquement la crise dont l'`id` et le `userId` correspondent. Si aucune crise ne correspond (inexistante ou appartenant à un autre utilisateur), elle renvoie `not_found` et rien n'est supprimé.

## Server Action de la fiche d'urgence

### `saveEmergencyCard`

Fichier : [`../features/emergency/actions.ts`](../features/emergency/actions.ts). Entrée : `EmergencyCardData`. Sortie : `ActionResult` (`data: null`).

L'action vérifie la session, applique la limite de débit (10 appels par minute), valide la fiche avec `emergencyCardSchema` ([`../features/emergency/schemas.ts`](../features/emergency/schemas.ts) : longueurs, nom obligatoire, téléphones) puis enregistre la fiche de l'utilisateur connecté (`upsert`).

## Server Actions des rendez-vous

Fichier : [`../features/appointments/actions.ts`](../features/appointments/actions.ts). Logique métier dans [`../features/appointments/service.ts`](../features/appointments/service.ts), accès aux données dans [`../features/appointments/repository.ts`](../features/appointments/repository.ts).

| Action | Entrée | Sortie | Comportement |
| --- | --- | --- | --- |
| `addAppointment` | `AppointmentInput` | `ActionResult<Appointment>` | Session (`unauthenticated`), limite de débit (`rate_limited`), validation `appointmentInputSchema` (`invalid_input`), plafond de 2 000 rendez-vous (`limit_reached`), puis création au nom de l'utilisateur de la session. |
| `updateAppointment` | `id: string`, `AppointmentInput` | `ActionResult<Appointment>` | Même contrôle, puis modification du seul rendez-vous dont l'`id` et le `userId` correspondent, sinon `not_found`. |
| `deleteAppointment` | `id: string` | `ActionResult` (`data: null`) | Session, limite de débit, puis suppression filtrée par `id` et `userId`, sinon `not_found`. |

`AppointmentInput` contient `date` (`AAAA-MM-JJ`, entre 1900 et le 31 décembre dans 5 ans), `time` (`HH:MM`), `type` (liste fermée), `professional` (120 caractères), `address` (200), `description` (500), `notes`, `questions` et `observations` (2 000 chacun) et `reminder` (`none`, `24h`, `48h` ou `7d`). Les champs inconnus, dont un éventuel `userId`, sont retirés.

La page [`../app/[locale]/rendez-vous/page.tsx`](../app/[locale]/rendez-vous/page.tsx) transmet au navigateur les rendez-vous de l'utilisateur (sans `userId`) et, pour le récapitulatif de consultation, la date et l'heure locales, le type et les déclencheurs (codes) de ses crises. Le récapitulatif est calculé dans le navigateur et n'est ni enregistré ni envoyé.

## Server Actions des traitements

Fichier : [`../features/medications/actions.ts`](../features/medications/actions.ts). Logique métier dans [`../features/medications/service.ts`](../features/medications/service.ts), calculs des prises et rappels dans [`../features/medications/schedule.ts`](../features/medications/schedule.ts), accès aux données dans [`../features/medications/repository.ts`](../features/medications/repository.ts).

| Action | Entrée | Sortie | Comportement |
| --- | --- | --- | --- |
| `addMedication` | `MedicationInput` | `ActionResult<Medication>` | Session (`unauthenticated`), limite de débit (`rate_limited`), validation `medicationInputSchema` (`invalid_input`), plafond de 200 traitements (`limit_reached`), puis création au nom de l'utilisateur de la session. |
| `updateMedication` | `id: string`, `MedicationInput` | `ActionResult<Medication>` | Même contrôle, puis modification du seul traitement dont l'`id` et le `userId` correspondent, sinon `not_found`. Les prises enregistrées ne changent pas. |
| `setMedicationArchived` | `id: string`, `archived: boolean` | `ActionResult<Medication>` | Archive ou réactive le traitement de l'utilisateur, sinon `not_found`. Un traitement archivé n'a plus de prise prévue ni de rappel. |
| `deleteMedication` | `id: string` | `ActionResult` (`data: null`) | Suppression filtrée par `id` et `userId` (prises supprimées en cascade), sinon `not_found`. |
| `recordIntake` | `{ medicationId, date?, time?, status }` | `ActionResult<MedicationIntake>` | Vérifie que le traitement appartient à l'utilisateur et n'est pas archivé. Traitement à horaires : la prise doit être prévue à `date` et `time`, au plus 7 jours avant aujourd'hui et pas dans le futur. « Si besoin » : `status` doit valoir `taken`, la prise est datée de l'heure du serveur. Plafond de 100 000 prises. Une même prise enregistrée deux fois remplace la première. |
| `cancelIntake` | `id: string` | `ActionResult` (`data: null`) | Suppression de la prise filtrée par `id` et `userId`, sinon `not_found`. |

`MedicationInput` contient `name` (1 à 120 caractères), `dose` (nombre positif, virgule ou point, normalisé en `"12.5"`), `doseUnit` (liste fermée), `frequency` (`daily`, `every_other_day`, `weekly`, `as_needed`), `weekDays` (1 à 7), `times` (1 à 6 horaires `HH:MM` distincts, vide pour `as_needed`), `startDate`, `endDate` (`""` si aucune, sinon après le début), `instructions` (500), `remindersEnabled` et `reminderMinutesBefore` (0, 15, 30 ou 60). Les champs inconnus, dont `userId`, sont retirés.

La page [`../app/[locale]/mes-traitements/page.tsx`](../app/[locale]/mes-traitements/page.tsx) transmet au navigateur les traitements de l'utilisateur et ses prises des 30 derniers jours (sans `userId`), avec l'instant de référence `localNow()` du fuseau `Europe/Paris`. Les rappels sont calculés dans le navigateur à partir de ces données ; aucun email ni notification n'est envoyé.

## Statistiques globales

Feature : [`../features/community-stats/`](../features/community-stats/README.md).

### Server Action `saveMyStatsConsent`

Fichier : [`../features/community-stats/actions.ts`](../features/community-stats/actions.ts).

| Entrée | Sortie | Comportement |
| --- | --- | --- |
| `{ consented: boolean; birthYear: number \| null }` | `ActionResult<{ consented, birthYear }>` | Session (`unauthenticated`), limite de 10 par minute (`rate_limited`), validation stricte `statsConsentSchema` : année entière entre 1900 et l'année en cours, tout champ en plus (dont `userId`) refusé (`invalid_input`). Enregistre le choix de l'utilisateur de la session ; un refus efface l'année de naissance. |

### Route `GET`/`POST /api/statistiques-globales/actualiser`

Fichier : [`../app/api/statistiques-globales/actualiser/route.ts`](../app/api/statistiques-globales/actualiser/route.ts). Appelée chaque jour par la tâche planifiée ([`../vercel.json`](../vercel.json)) ou à la main.

| Requête | Réponse |
| --- | --- |
| `CRON_SECRET` absent côté serveur | `503` `{ ok: false, error }`, rien n'est calculé. |
| En-tête `Authorization` différent de `Bearer <CRON_SECRET>` | `401` `{ ok: false, error }`. |
| Calcul réussi | `200` `{ ok: true, day, computedAt, contributors }` : uniquement des compteurs. |
| Erreur pendant le calcul | `500` avec un message générique ; le journal ne contient que le type de l'erreur. L'ancien instantané reste affiché. |

### Page publique

`/statistiques-globales` lit uniquement le dernier instantané (`getLatestSnapshot`). Les filtres de l'URL (`periode`, `age`, `type`) sont lus par `parseFilters` : toute valeur inconnue revient à « tout » et l'âge ne peut pas être croisé avec le type. Les règles d'anonymisation sont décrites dans [`community-stats.md`](./community-stats.md#calcul-et-anonymisation).

## Limites de débit et de volume

Ces limites protègent la base contre les écritures en rafale (script, double-clic répété, compte compromis) et contre le remplissage illimité d'un compte. Elles sont toutes vérifiées côté serveur et stockées en base PostgreSQL : sur un hébergement serverless, chaque instance a sa propre mémoire, un compteur en mémoire ne serait donc pas partagé.

| Cible | Limite | Clé | Réponse en cas de dépassement |
| --- | --- | --- | --- |
| `addSeizure` | 30 appels par minute | utilisateur de la session | `{ ok: false, error: { code: "rate_limited", message: "Trop de demandes en peu de temps…" } }` |
| `updateSeizure` | 30 appels par minute | utilisateur de la session | idem |
| `addAppointment`, `updateAppointment`, `deleteAppointment` | 30 appels par minute chacune | utilisateur de la session | idem |
| `addMedication`, `updateMedication`, `setMedicationArchived`, `deleteMedication` | 30 appels par minute chacune | utilisateur de la session | idem |
| `recordIntake`, `cancelIntake` | 60 appels par minute chacune | utilisateur de la session | idem |
| `saveEmergencyCard` | 10 appels par minute | utilisateur de la session | idem |
| Crises par utilisateur | 10 000 au maximum | utilisateur de la session | `{ ok: false, error: { code: "limit_reached", message: "Limite de 10 000 crises atteinte…" } }` |
| Rendez-vous par utilisateur | 2 000 au maximum | utilisateur de la session | `{ ok: false, error: { code: "limit_reached", message: "Limite de 2 000 rendez-vous atteinte…" } }` |
| Traitements par utilisateur | 200 au maximum | utilisateur de la session | `{ ok: false, error: { code: "limit_reached", message: "Limite de 200 traitements atteinte…" } }` |
| Prises par utilisateur | 100 000 au maximum | utilisateur de la session | `{ ok: false, error: { code: "limit_reached", message: "Limite de 100 000 prises enregistrées atteinte…" } }` |
| `/api/auth/sign-in/*` | 5 requêtes par minute | IP + route | HTTP `429` avec l'en-tête `X-Retry-After` |
| `/api/auth/sign-up/email` | 10 requêtes par heure | IP + route | HTTP `429` |
| `/api/auth/is-username-available` | 30 requêtes par minute | IP + route | HTTP `429` |
| `/change-password`, `/change-email` | 3 requêtes par 10 s (règle par défaut de Better Auth) | IP + route | HTTP `429` |
| `addMyEmail` | 5 appels par heure | utilisateur de la session | `{ ok: false, error: "Trop de demandes. Réessaie dans une heure." }` |
| `/api/auth/request-password-reset`, `/send-verification-email` | 3 requêtes par minute (règle par défaut de Better Auth) | IP + route | HTTP `429` |
| Autres routes `/api/auth/*` | 100 requêtes par minute | IP + route | HTTP `429` |

Détails :

- **Server Actions** : [`../lib/rate-limit.ts`](../lib/rate-limit.ts) utilise une fenêtre fixe dans la table `ActionRateLimit`. Une seule requête SQL (`INSERT … ON CONFLICT DO UPDATE … RETURNING`) incrémente ou réinitialise le compteur, ce qui reste correct avec des appels simultanés. Chaque appel compte, même invalide. Les compteurs sont supprimés en cascade avec le compte. Les valeurs sont dans [`../features/calendar/limits.ts`](../features/calendar/limits.ts), [`../features/appointments/limits.ts`](../features/appointments/limits.ts) et [`../features/emergency/limits.ts`](../features/emergency/limits.ts).
- **Plafond de crises** : `addSeizure` compte les crises de l'utilisateur avant l'ajout. Des ajouts simultanés peuvent dépasser le plafond de quelques unités ; la limite de débit borne cet écart.
- **Better Auth** : `rateLimit` dans [`../features/auth/auth.ts`](../features/auth/auth.ts), `storage: "database"` (table `rateLimit`). Toutes les requêtes comptent, réussies ou non. La limite est active partout sauf avec `next dev` (`NODE_ENV=development`), donc hors développement local et tests e2e. Les appels serveur `auth.api.*` ne sont pas limités : seules les requêtes HTTP vers `/api/auth/*` le sont.
- **Adresse IP** : Better Auth lit `x-forwarded-for` et ne lui fait confiance que s'il contient une seule adresse, ce qui est normalement le cas sur Vercel. Derrière un autre proxy qui ajoute sa propre adresse, configurer `advanced.ipAddress.trustedProxies` ; sinon tous les visiteurs partagent un seul compteur.

## Server Actions du compte

Fichier : [`../features/account/actions.ts`](../features/account/actions.ts). Chaque action vérifie la session, n'agit que sur l'utilisateur de la session et renvoie `{ ok: true }` ou `{ ok: false, error }` (sauf `exportMyData`). Aucun identifiant utilisateur n'est lu dans l'entrée.

| Action | Entrée | Comportement |
| --- | --- | --- |
| `exportMyData` | aucune | Renvoie le profil, les crises, les rendez-vous, les traitements, les prises, la fiche d'urgence et le choix pour les statistiques globales (`statsConsent`) selon une liste blanche de champs. |
| `updateMyProfile` | `{ name: string }` | Valide le nom (1 à 50 caractères, sans caractère de contrôle) puis appelle `auth.api.updateUser`. |
| `changeMyPassword` | `{ currentPassword: string; newPassword: string }` | Valide les longueurs (8 à 128), puis `auth.api.changePassword` vérifie l'ancien mot de passe et `auth.api.revokeOtherSessions` déconnecte les autres appareils en gardant la session courante. Erreur générique en cas d'échec. |
| `deleteMyAccount` | `password: string` | `auth.api.deleteUser` vérifie le mot de passe et supprime le compte ; crises, rendez-vous, traitements, prises, fiche d'urgence et choix de participation partent en cascade. |
| `changeLanguage` | `locale: string` | Seule action utilisable sans session. Refuse une langue non prise en charge (« Langue non prise en charge. »), pose le cookie `langue` (un an, `httpOnly`, `SameSite=Lax`) et, si une session existe, enregistre la langue dans `user.locale` du compte de la session. |

Les messages d'erreur des actions restent en français ; les composants les affichent traduits avec `error(message)` de `lib/i18n` (section `errors` des dictionnaires).

## Données renvoyées au calendrier

Le calendrier reçoit uniquement les champs nécessaires à l'interface :

```ts
{
  id: string;
  occurredAt: string;      // instant ISO 8601 en UTC
  timeZone: string;        // fuseau de la saisie
  date: string;            // AAAA-MM-JJ, calculée à partir de occurredAt dans timeZone
  time: string;            // HH:MM, idem
  type: SeizureTypeCode;   // code stable, libellé dans features/calendar/options.ts
  durationSeconds: number | null; // durée en secondes, null si non précisée
  triggers: SeizureTriggerCode[]; // vide : aucun déclencheur identifié
  notes: string | null;
}
```

Les pages lisent les crises avec `listSeizures` ([`../features/calendar/repository.ts`](../features/calendar/repository.ts)), qui ne sélectionne que les colonnes structurées. Les textes affichés (libellés, durée) sont calculés dans l'application.

Les secrets, mots de passe et données internes Better Auth ne sont jamais transmis au Client Component.

## Proxy de protection

Le fichier [`../proxy.ts`](../proxy.ts) contrôle la présence du cookie de session pour `/calendrier`, `/rendez-vous`, `/mes-traitements`, `/statistiques`, `/parametres/*` et `/urgence/modifier`. La vérification de sécurité complète reste faite côté serveur dans la page et les Server Actions : le proxy ne remplace pas le contrôle d'autorisation.

Pour toutes les pages (pas les routes `/api/`), il réécrit ensuite l'adresse vers `/{langue}/…` (cookie `langue`, puis `Accept-Language`, puis français) sans changer l'URL visible.

## Ajouter une nouvelle API

1. Déterminer si un Server Action suffit ou si une route HTTP est nécessaire.
2. Définir l'entrée par un schéma Zod partagé et la valider côté serveur ; renvoyer un `ActionResult`.
3. Vérifier la session et le propriétaire des données.
4. Ne renvoyer que les champs nécessaires.
5. Ajouter la fonction dans [`functions.md`](./functions.md).
6. Mettre à jour le README de la feature concernée.
