# Dossier `prisma`

Le dossier `prisma` contient la définition de la base PostgreSQL, les migrations et les fichiers nécessaires à la génération du client Prisma.

## Arborescence

```text
prisma/
├─ README.md
├─ schema.prisma
└─ migrations/
   ├─ migration_lock.toml
   ├─ 20261123231953_init/
   │  └─ migration.sql
   ├─ 20261123233924_add_auth/
   │  └─ migration.sql
   ├─ 20261126034408_add_emergency_card/
   │  └─ migration.sql
   ├─ 20261204120000_add_rate_limits/
   │  └─ migration.sql
   ├─ 20261205120000_add_username/
   │  └─ migration.sql
   ├─ 20261206120000_add_appointments/
   │  └─ migration.sql
   ├─ 20261207120000_add_seizure_duration_seconds/
   │  └─ migration.sql
   └─ 20261208120000_add_medications/
      └─ migration.sql
scripts/
└─ verifier-durees-crises.mjs
```

| Migration | Contenu |
| --- | --- |
| `20261123231953_init` | Table `Seizure`. |
| `20261123233924_add_auth` | Tables Better Auth (`user`, `session`, `account`, `verification`) et relation avec les crises. |
| `20261126034408_add_emergency_card` | Table `EmergencyCard` (une fiche par utilisateur). |
| `20261204120000_add_rate_limits` | Tables `rateLimit` (Better Auth) et `ActionRateLimit` (Server Actions). |
| `20261205120000_add_username` | Colonnes facultatives `username` (unique) et `displayUsername` sur `user`, pour l'inscription par identifiant. |
| `20261206120000_add_appointments` | Table `Appointment` (rendez-vous médicaux), index `[userId, date]`, suppression en cascade avec l'utilisateur. |
| `20261207120000_add_seizure_duration_seconds` | Colonne facultative `Seizure.durationSeconds` et rétro-remplissage des crises existantes à partir du texte `duration`, conservé. |
| `20261208120000_add_medications` | Tables `Medication` (traitements) et `MedicationIntake` (prises), index `[userId]` et `[userId, scheduledDate]`, unicité `[medicationId, scheduledDate, scheduledTime]`, suppression en cascade avec l'utilisateur (et des prises avec leur traitement). Aucune donnée existante modifiée. |

## Fichiers principaux

| Fichier | Rôle |
| --- | --- |
| [`schema.prisma`](../prisma/schema.prisma) | Décrit les modèles, relations, index et générateur Prisma. |
| [`migrations/`](../prisma/migrations/) | Contient l'historique versionné des changements de schéma. |
| [`migrations/migration_lock.toml`](../prisma/migrations/migration_lock.toml) | Verrouille le fournisseur PostgreSQL utilisé par les migrations. |

La configuration CLI complémentaire se trouve dans [`../prisma7.config.ts`](../prisma7.config.ts). Elle utilise `DATABASE_URL_UNPOOLED` (connexion directe) pour les migrations et Prisma Studio, tandis que l'application utilise `DATABASE_URL` (connexion poolée) via [`../lib/prisma.ts`](../lib/prisma.ts).

## Modèles actuels

### `Seizure`

Stocke une crise déclarée par un utilisateur :

- date et heure, en texte `AAAA-MM-JJ` et `HH:MM` : heure locale saisie par l'utilisateur, sans fuseau, comme pour les rendez-vous ;
- type de crise ;
- durée : en secondes (`durationSeconds`, `null` si non précisée), saisie en minutes et secondes avec des chiffres uniquement, et le texte affiché (`duration`, « 1 min 30 s ») généré par le serveur ;
- déclencheur ;
- utilisateur propriétaire ;
- date de création.

Un index est défini sur `userId` et `date` pour accélérer l'affichage du calendrier personnel.

Depuis l'issue #26, la durée n'est plus saisie en texte libre : le serveur reçoit un nombre entier de secondes (1 à 86 400) et génère `duration` à partir de lui (voir [`features/calendar/README.md`](../features/calendar/README.md#saisie-de-la-durée)). Les crises antérieures gardent leur texte d'origine ; leur `durationSeconds` a été rempli par la migration `20261207120000_add_seizure_duration_seconds`, qui lit ce texte avec la règle de `parseDurationSeconds` ([`features/calendar/duration.ts`](../features/calendar/duration.ts)) reproduite en SQL. Pour une crise récente, `parseDurationSeconds(duration)` redonne toujours `durationSeconds` : le script de vérification reste valable après la mise en service.

### `Appointment`

Stocke un rendez-vous médical d'un utilisateur : date et heure locales (`AAAA-MM-JJ`, `HH:MM`), type, professionnel ou établissement, adresse, description, notes personnelles, questions à poser, observations après la consultation et délai de rappel choisi (`reminder` : `none`, `24h`, `48h` ou `7d`, enregistré mais pas encore envoyé).

Un index est défini sur `userId` et `date`. Les écritures passent par [`features/appointments/actions.ts`](../features/appointments/actions.ts), filtrées par l'utilisateur de la session.

### `Medication`

Stocke un traitement d'un utilisateur : nom, dose normalisée (`"12.5"`) et unité, fréquence (`daily`, `every_other_day`, `weekly`, `as_needed`), jours de la semaine (`Int[]`, 1 = lundi), horaires (`String[]`, `HH:MM` locaux), dates de début et de fin facultative (`AAAA-MM-JJ`), consignes, rappels activés et avance du rappel en minutes, date d'archivage (`archivedAt`, `null` si actif).

Un index est défini sur `userId`. Les écritures passent par [`features/medications/actions.ts`](../features/medications/actions.ts), filtrées par l'utilisateur de la session.

### `MedicationIntake`

Stocke une prise renseignée : date et horaire de la prise prévue (`scheduledDate`, `scheduledTime` ; heure réelle pour une prise « si besoin »), statut `taken` ou `missed` et instant d'enregistrement `recordedAt`. Elle référence à la fois son traitement et l'utilisateur, tous deux en cascade.

La contrainte unique `[medicationId, scheduledDate, scheduledTime]` garantit une seule ligne par prise prévue : un second enregistrement remplace le statut (`upsert`). L'index `[userId, scheduledDate]` accélère l'historique.

### `EmergencyCard`

Stocke la fiche d'urgence d'un utilisateur : nom, personne à contacter, type d'épilepsie, durée habituelle des crises, gestes à faire et à éviter, médicaments, allergies et coordonnées du neurologue.

`userId` est unique : un utilisateur a au plus une fiche. Elle est enregistrée par `upsert` dans [`features/emergency/actions.ts`](../features/emergency/actions.ts).

### `ActionRateLimit`

Compteur de la limite de débit des Server Actions, une ligne par couple `(userId, action)` : `count` et `windowStart` (début de la fenêtre). Écrit uniquement par [`lib/rate-limit.ts`](../lib/rate-limit.ts), supprimé en cascade avec l'utilisateur.

### Modèles Better Auth

Les modèles `User`, `Session`, `Account` et `Verification` sont utilisés par Better Auth pour gérer les comptes, les sessions et l'authentification par email ou identifiant et mot de passe.

`User.username` (unique, en minuscules) et `User.displayUsername` viennent du plugin `username` de Better Auth. Ils sont `null` pour un compte inscrit avec un email. Un compte inscrit avec un simple identifiant a une adresse factice `<uuid>@no-email.invalid` dans `email` (Better Auth exige un email) et `emailVerified = true` : cette adresse n'est jamais affichée, exportée ni utilisée pour envoyer un message (voir [`features/auth/README.md`](../features/auth/README.md#inscription-avec-un-identifiant)).

`RateLimit` (table `rateLimit`) stocke les compteurs de la limite de débit de Better Auth : `key` (IP + route), `count` et `lastRequest` (horodatage en millisecondes). Better Auth supprime lui-même les lignes expirées.

Les relations utilisent `onDelete: Cascade` : la suppression d'un utilisateur supprime également ses sessions, ses comptes associés, ses crises et sa fiche d'urgence. Ce comportement est utilisé par la suppression de compte de la page `/parametres/compte` et vérifié par [`features/account/cascade.integration.test.ts`](../features/account/cascade.integration.test.ts).

## Client généré

Le générateur Prisma produit le client dans [`../app/generated/prisma/`](../app/generated/prisma/) :

```prisma
generator client {
  provider = "prisma-client"
  output   = "../app/generated/prisma"
}
```

Ce dossier est généré automatiquement et ignoré par Git. Il ne doit pas être modifié manuellement. Le client est ensuite exposé à l'application par [`../lib/prisma.ts`](../lib/prisma.ts).

## Commandes principales

Après une modification de [`schema.prisma`](../prisma/schema.prisma) :

```bash
# Vérifier le schéma
pnpm exec prisma validate

# Formater le schéma
pnpm exec prisma format

# Créer et appliquer une migration en développement
pnpm exec prisma migrate dev --name description_du_changement

# Régénérer le client Prisma
pnpm exec prisma generate
```

Pour un déploiement :

```bash
pnpm exec prisma migrate deploy
```

Pour consulter l'état des migrations :

```bash
pnpm exec prisma migrate status
```

### Vérifier le rétro-remplissage des durées

Le script [`scripts/verifier-durees-crises.mjs`](../prisma/scripts/verifier-durees-crises.mjs) compare `durationSeconds` à la valeur calculée par l'application pour chaque crise et affiche les durées moyennes avant/après. Il n'affiche que des compteurs et des identifiants. La base est toujours indiquée explicitement par `VERIFY_DATABASE_URL` :

```bash
# Sur une copie de la base (branche Neon créée depuis la prod), après migrate deploy
VERIFY_DATABASE_URL="postgresql://…" pnpm run prisma:verifier-durees
# Réécrit les lignes divergentes s'il y en a
VERIFY_DATABASE_URL="postgresql://…" pnpm run prisma:verifier-durees -- --corriger
```

Code de sortie `1` s'il reste des lignes divergentes (sans `--corriger`), `0` sinon.

## Nommage des tables

Choix retenu (issue #26) : **les noms actuels sont conservés**, aucune table n'est renommée.

| Famille | Modèles | Nom SQL |
| --- | --- | --- |
| Tables de Better Auth | `User`, `Session`, `Account`, `Verification`, `RateLimit` | `@@map` vers le nom du schéma de référence de Better Auth : `user`, `session`, `account`, `verification`, `rateLimit`. |
| Tables métier | `Seizure`, `Appointment`, `Medication`, `MedicationIntake`, `EmergencyCard`, `ActionRateLimit` | Pas de `@@map` : nom du modèle Prisma en PascalCase. |

Raisons :

- l'application n'accède aux tables que par le client Prisma, qui utilise les noms de modèles : le nom SQL n'apparaît que dans les migrations, les scripts et les tests en SQL brut ;
- garder les noms de Better Auth facilite la comparaison avec le schéma que sa CLI génère et l'ajout de ses plugins ;
- renommer une table contenant des données de santé en production pour un gain purement cosmétique ajoute un risque (migration, sauvegardes, requêtes SQL existantes) sans bénéfice fonctionnel.

Règles pour la suite :

- un nouveau modèle métier n'a pas de `@@map` ;
- un modèle ajouté par un plugin Better Auth prend le `@@map` du nom proposé par Better Auth ;
- les colonnes restent en camelCase, sans `@map` ;
- en SQL brut, les noms sont entre guillemets doubles : `"Seizure"`, `"durationSeconds"`, `"user"`.

## Workflow recommandé

1. Modifier [`schema.prisma`](../prisma/schema.prisma).
2. Exécuter `prisma format` et `prisma validate`.
3. Créer une migration avec un nom explicite.
4. Vérifier la migration générée.
5. Régénérer le client Prisma.
6. Tester l'application avec `pnpm build`.
7. Déployer les migrations avec `prisma migrate deploy`.

Les migrations doivent être commitées avec le schéma. Elles constituent l'historique reproductible de la structure de la base.

## Données et sécurité

- La base utilise PostgreSQL via Neon.
- L'application se connecte avec `DATABASE_URL`, les migrations avec `DATABASE_URL_UNPOOLED`.
- Les tests d'intégration et E2E utilisent une base séparée, `DATABASE_URL_TEST` (fichier `.env.test`), qui ne doit jamais être la base réelle.
- Ne jamais commiter une URL de connexion contenant un secret.
- Les requêtes de crises doivent toujours filtrer sur `userId` côté serveur.
- Toute migration destructive doit être vérifiée et validée avant exécution. `prisma migrate reset`, `db push --force-reset` et `db push --accept-data-loss` ne doivent jamais être lancées sans confirmation explicite.
