# Base de données

## Technologie

La base utilise PostgreSQL : hébergé sur Neon en production et en CI, dans un conteneur Docker ([`../compose.dev.yaml`](../compose.dev.yaml)) en développement local, sans compte Neon. Prisma 7 fournit le schéma, les migrations et le client TypeScript.

Fichiers principaux :

- [`../prisma/schema.prisma`](../prisma/schema.prisma) : modèles et relations ;
- [`../prisma/migrations/`](../prisma/migrations/) : historique des changements ;
- [`../lib/prisma.ts`](../lib/prisma.ts) : instance Prisma partagée ;
- [`../lib/database-driver.ts`](../lib/database-driver.ts) : choix du pilote (`neon` ou `pg`) selon l'URL ;
- [`../prisma/scripts/setup-dev.ts`](../prisma/scripts/setup-dev.ts) et [`seed-dev.ts`](../prisma/scripts/seed-dev.ts) : préparation de la base locale et données fictives ;
- [`../prisma7.config.ts`](../prisma7.config.ts) : configuration CLI Prisma ;
- [`../app/generated/prisma/`](../app/generated/prisma/) : client généré, à ne pas modifier.

## Variables d'environnement

```env
DATABASE_URL="postgresql://...pooler..."
DATABASE_URL_UNPOOLED="postgresql://...direct..."
```

`DATABASE_URL` est utilisée par l'application. `DATABASE_URL_UNPOOLED` est utilisée par Prisma pour les migrations et Prisma Studio.

En local ([`../.env.development.example`](../.env.development.example)), les deux valent `postgresql://epilepsie:epilepsie@127.0.0.1:5432/epilepsie` : pas de pooler. L'adresse `127.0.0.1` est volontaire : la base Docker n'écoute qu'en IPv4, et sur certains Windows `localhost` désigne d'abord `::1` (IPv6), d'où l'erreur « Can't reach database server at localhost:5432 ». Le pilote est choisi d'après l'hôte : adaptateur Neon pour `*.neon.tech`, adaptateur `pg` (TCP) sinon ; `DATABASE_DRIVER=neon|pg` force le choix. Préparation : `npm run db:up` puis `npm run db:setup` (voir [`prisma.md`](./prisma.md#environnement-local-issue-115)).

Ne jamais versionner les valeurs réelles de ces variables.

## Modèles

| Modèle | Rôle |
| --- | --- |
| `User` | Compte utilisateur Better Auth. `username` (unique) et `displayUsername` sont remplis pour un compte inscrit avec un simple identifiant, qui reçoit une adresse factice `@no-email.invalid` jamais affichée. `locale` (`VARCHAR(8)`, facultatif) garde la langue choisie (`fr`, `en`) ; `NULL` : la langue du navigateur s'applique. |
| `Session` | Session de connexion et expiration. |
| `Account` | Identifiants et données de compte Better Auth. |
| `Verification` | Données de vérification Better Auth. |
| `Seizure` | Crise enregistrée par un utilisateur, en types structurés : instant (`occurredAt`, `TIMESTAMPTZ`) et fuseau de la saisie (`timeZone`), type (énumération `SeizureType`), durée en secondes (`durationSeconds`, `null` si non précisée), déclencheurs (liste de `SeizureTrigger`) et notes. Les anciennes colonnes texte (`date`, `time`, `type`, `duration`, `trigger`) restent jusqu'à une migration ultérieure (voir [`prisma.md`](./prisma.md#migration-des-crises-vers-les-types-structurés-issue-121)). |
| `Appointment` | Rendez-vous médical d'un utilisateur (consultation, examen, hospitalisation), avec notes, observations et délai de rappel. |
| `Medication` | Traitement d'un utilisateur : nom, dose et unité, fréquence, jours, horaires, période, consignes, rappels, date d'archivage. |
| `MedicationIntake` | Prise renseignée (effectuée ou oubliée) d'un traitement, une seule par prise prévue, avec son instant d'enregistrement. |
| `EmergencyCard` | Fiche d'urgence d'un utilisateur. |
| `RateLimit` | Compteurs de la limite de débit de Better Auth (par IP et par route). |
| `ActionRateLimit` | Compteurs de la limite de débit des Server Actions (par utilisateur et par action). |
| `StatsConsent` | Choix de participation aux statistiques globales (accord ou refus) et année de naissance facultative ; une ligne au plus par utilisateur, absente tant qu'il n'a pas répondu. |
| `CommunityStatsSnapshot` | Instantané quotidien des statistiques globales : agrégats anonymisés en JSON, une ligne par jour (`day` unique), conservé 30 jours. Aucune donnée individuelle. |

`Seizure.userId` et `Appointment.userId` référencent `User.id`. Leurs index `[userId, date]` accélèrent le chargement du calendrier personnel et de la page des rendez-vous. `Medication.userId` (index `[userId]`) et `MedicationIntake.userId` (index `[userId, scheduledDate]`) référencent aussi `User.id` ; `MedicationIntake.medicationId` référence `Medication.id`. `StatsConsent.userId` (clé primaire) référence `User.id` ; `CommunityStatsSnapshot` n'a aucune relation. Les relations utilisent `onDelete: Cascade` pour supprimer les données dépendantes avec leur propriétaire : supprimer un traitement supprime ses prises, supprimer un compte supprime tout.

Nommage des tables : les tables de Better Auth sont en minuscules (`@@map` : `user`, `session`, `account`, `verification`, `rateLimit`), les tables métier gardent le nom du modèle en PascalCase (`Seizure`, `Appointment`, `Medication`, `MedicationIntake`, `EmergencyCard`, `ActionRateLimit`, `StatsConsent`, `CommunityStatsSnapshot`). Ce choix est conservé volontairement, sans renommage ; le détail et les règles pour un nouveau modèle sont dans [`prisma.md`](./prisma.md#nommage-des-tables).

## Workflow de modification

```bash
npx prisma format
npx prisma validate
npx prisma migrate dev --name description_du_changement
npx prisma generate
```

Avant de déployer :

```bash
npx prisma migrate status
npx prisma migrate deploy
```

Les fichiers de migration doivent être relus, committés avec le schéma et appliqués dans l'ordre. Ne jamais modifier une migration déjà appliquée en production : créer une nouvelle migration.

## Sécurité des requêtes

- Toute requête de crise doit être filtrée par `userId` côté serveur.
- Ne jamais utiliser un `userId` fourni par le navigateur pour autoriser un accès.
- Valider les entrées avant `create`, `update` ou `delete`.
- Les écritures de crises et de fiche d'urgence sont limitées en débit et en volume (voir [`API.md`](./API.md#limites-de-débit-et-de-volume)).
- Les commandes destructives comme `migrate reset` nécessitent une confirmation explicite.
- Les données médicales ne doivent pas être journalisées.
