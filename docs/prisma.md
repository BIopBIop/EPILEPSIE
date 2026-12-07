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
   ├─ 20261208120000_add_medications/
   │  └─ migration.sql
   ├─ 20261209120000_structure_seizures/
   │  └─ migration.sql
   └─ 20261210120000_add_community_stats/
      └─ migration.sql
scripts/
├─ verifier-crises.mjs         # Vérification (et correction) de la conversion des crises
├─ retour-arriere-crises.sql   # Retour arrière vers l'ancien format des crises
├─ setup-dev.ts                # npm run db:setup : migrations des bases locales + données fictives
├─ seed-dev.ts                 # npm run db:seed : données fictives du compte de développement
├─ dev-seed-data.ts            # Jeu de données fictives (fonction pure)
└─ dev-seed-data.test.ts
dev/
└─ create-test-database.sql    # Crée la base epilepsie_test au premier démarrage de compose.dev.yaml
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
| `20261209120000_structure_seizures` | Crises en types structurés (issue #121, étapes 1 et 2) : énumérations `SeizureType` et `SeizureTrigger`, colonnes facultatives `occurredAt`, `timeZone`, `typeCode`, `triggers`, `notes`, `updatedAt`, index `[userId, occurredAt]`, anciennes colonnes texte rendues facultatives, puis conversion des crises existantes. Aucune colonne supprimée. |
| `20261210120000_add_community_stats` | Statistiques globales (issue #106) : tables `StatsConsent` (choix de participation, clé `userId`, cascade avec l'utilisateur) et `CommunityStatsSnapshot` (instantanés agrégés, `day` unique). Migration additive : aucune donnée existante modifiée. |

## Fichiers principaux

| Fichier | Rôle |
| --- | --- |
| [`schema.prisma`](../prisma/schema.prisma) | Décrit les modèles, relations, index et générateur Prisma. |
| [`migrations/`](../prisma/migrations/) | Contient l'historique versionné des changements de schéma. |
| [`migrations/migration_lock.toml`](../prisma/migrations/migration_lock.toml) | Verrouille le fournisseur PostgreSQL utilisé par les migrations. |

La configuration CLI complémentaire se trouve dans [`../prisma7.config.ts`](../prisma7.config.ts). Elle utilise `DATABASE_URL_UNPOOLED` (connexion directe) pour les migrations et Prisma Studio, tandis que l'application utilise `DATABASE_URL` (connexion poolée) via [`../lib/prisma.ts`](../lib/prisma.ts).

## Modèles actuels

### `Seizure`

Stocke une crise déclarée par un utilisateur, en types structurés (issue #121) :

| Champ Prisma | Colonne | Type SQL | Contenu |
| --- | --- | --- | --- |
| `occurredAt` | `occurredAt` | `TIMESTAMPTZ` | Instant de la crise. |
| `timeZone` | `timeZone` | `VARCHAR(64)` | Fuseau IANA de la saisie (`Europe/Paris`) : l'heure affichée est `occurredAt` vue dans ce fuseau. |
| `type` | `typeCode` | énumération `SeizureType` | `ABSENCE`, `FOCAL`, `MYOCLONIC`, `TONIC_CLONIC`, `OTHER`. |
| `durationSeconds` | `durationSeconds` | `INTEGER` | Durée de 1 à 86 400 s, `null` si non précisée. |
| `triggers` | `triggers` | `SeizureTrigger[]` | `FATIGUE`, `SLEEP_DEPRIVATION`, `STRESS`, `MISSED_MEDICATION`, `OTHER` ; liste vide : aucun identifié. |
| `notes` | `notes` | `VARCHAR(500)` | Notes libres, facultatives. |
| `createdAt`, `updatedAt` | idem | `TIMESTAMP(3)` | Dates de création et de dernière modification. |

Les énumérations stockent des codes stables ; les libellés français sont dans [`features/calendar/options.ts`](../features/calendar/options.ts). Un index est défini sur `userId` et `occurredAt` pour l'affichage du calendrier personnel.

`occurredAt`, `timeZone` et `type` sont encore facultatifs en base : une crise écrite par l'ancien code juste après la migration n'a pas encore de valeurs structurées. L'application ignore ces lignes à la lecture tant que la conversion n'a pas été relancée (voir plus bas). Ils deviendront obligatoires à l'étape 3.

#### Anciennes colonnes (à supprimer)

Les colonnes texte d'avant l'issue #121 restent en base, facultatives, sous des noms de champs Prisma explicites : `legacyDate` (`date`), `legacyTime` (`time`), `legacyType` (`type`), `legacyDuration` (`duration`) et `legacyTrigger` (`trigger`), avec leur index `[userId, date]`. Le code de l'application ne les lit jamais et ne les écrit pas ; il les remet à `null` quand il modifie une crise. Ainsi, une crise qui a encore ses anciennes colonnes n'a jamais été modifiée depuis la conversion : ses anciennes valeurs sont exactement celles d'origine, ce qui permet de vérifier la conversion et de revenir en arrière sans perte.

La colonne SQL du type s'appelle `typeCode` parce que `type` est encore occupée par l'ancien libellé. Elle sera renommée en `type` à l'étape 3.

Historique de la durée (issue #26) : la durée n'est plus saisie en texte libre depuis la migration `20261207120000_add_seizure_duration_seconds`, qui a rempli `durationSeconds` en lisant l'ancien texte avec la règle de `parseDurationSeconds` ([`features/calendar/duration.ts`](../features/calendar/duration.ts)) reproduite en SQL.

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

### `StatsConsent`

Choix de l'utilisateur pour les statistiques globales anonymisées (issue #106) : `consented` (accord ou refus/retrait) et `birthYear` facultative (tranches d'âge uniquement, effacée au refus ou au retrait). Clé primaire `userId`, suppression en cascade. Aucune ligne signifie « pas encore de réponse » : aucune donnée n'est utilisée. Voir [`features/community-stats/README.md`](../features/community-stats/README.md#consentement).

### `CommunityStatsSnapshot`

Instantané quotidien des statistiques globales : `day` (AAAA-MM-JJ UTC, unique : un recalcul le même jour remplace la ligne), `computedAt`, `contributors` et `data` (JSON des agrégats anonymisés, petits effectifs déjà masqués). Aucune référence à un utilisateur. Les instantanés de plus de 30 jours sont supprimés à chaque calcul.

### Modèles Better Auth

Les modèles `User`, `Session`, `Account` et `Verification` sont utilisés par Better Auth pour gérer les comptes, les sessions et l'authentification par email ou identifiant et mot de passe.

`User.username` (unique, en minuscules) et `User.displayUsername` viennent du plugin `username` de Better Auth. Ils sont `null` pour un compte inscrit avec un email. Un compte inscrit avec un simple identifiant a une adresse factice `<uuid>@no-email.invalid` dans `email` (Better Auth exige un email) et `emailVerified = true` : cette adresse n'est jamais affichée, exportée ni utilisée pour envoyer un message (voir [`features/auth/README.md`](../features/auth/README.md#inscription-avec-un-identifiant)).

`RateLimit` (table `rateLimit`) stocke les compteurs de la limite de débit de Better Auth : `key` (IP + route), `count` et `lastRequest` (horodatage en millisecondes). Better Auth supprime lui-même les lignes expirées.

Les relations utilisent `onDelete: Cascade` : la suppression d'un utilisateur supprime également ses sessions, ses comptes associés, ses crises, sa fiche d'urgence et son choix de participation aux statistiques globales. Ce comportement est utilisé par la suppression de compte de la page `/parametres/compte` et vérifié par [`features/account/cascade.integration.test.ts`](../features/account/cascade.integration.test.ts).

### Langue du compte (`user.locale`)

La table `user` de Better Auth a une colonne `locale` (`VARCHAR(8)`, facultative), ajoutée par la migration `20261211120000_add_user_locale` : code de la langue choisie (`fr`, `en`). `NULL` signifie « aucun choix » : la langue du navigateur s'applique. La migration n'ajoute qu'une colonne vide, sans toucher aux données existantes. Seule l'action `changeLanguage` l'écrit (`input: false` dans Better Auth). 8 caractères laissent la place à un code régional (`pt-BR`).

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
npx prisma validate

# Formater le schéma
npx prisma format

# Créer et appliquer une migration en développement
npx prisma migrate dev --name description_du_changement

# Régénérer le client Prisma
npx prisma generate
```

Pour un déploiement :

```bash
npx prisma migrate deploy
```

Pour consulter l'état des migrations :

```bash
npx prisma migrate status
```

### Migration des crises vers les types structurés (issue #121)

Plan en trois étapes, chacune déployable sans coupure :

| Étape | Où | Contenu |
| --- | --- | --- |
| 1. Ajouter | migration `20261209120000_structure_seizures` | Nouvelles colonnes facultatives à côté des anciennes ; anciennes colonnes rendues facultatives. L'ancien code fonctionne encore sur ce schéma. |
| 2. Convertir | même migration (instruction `UPDATE`) | Conversion idempotente des crises existantes, décrite ci-dessous. |
| 3. Nettoyer | migration ultérieure, après vérification en production | Supprimer `date`, `time`, `type`, `duration`, `trigger` et l'index `[userId, date]`, renommer `typeCode` en `type`, rendre `occurredAt`, `timeZone` et `type` obligatoires, retirer les champs `legacy*`, `CLEAR_LEGACY` ([`features/calendar/repository.ts`](../features/calendar/repository.ts)), le script de vérification et le script de retour arrière. |

#### Règles de conversion

Écrites en SQL dans la migration et en TypeScript dans `convertLegacySeizure` ([`features/calendar/legacy.ts`](../features/calendar/legacy.ts)) ; le test [`structure-backfill.integration.test.ts`](../features/calendar/structure-backfill.integration.test.ts) vérifie qu'elles donnent les mêmes valeurs.

| Ancienne valeur | Nouvelle valeur | Cas non convertible (compté) |
| --- | --- | --- |
| `date` + `time` | `occurredAt` = cette heure locale à `Europe/Paris` (heure d'été comprise) ; `timeZone` = `Europe/Paris` | Date ou heure illisible (format, date inexistante, année avant 1900) : `occurredAt` = `createdAt`, la date d'enregistrement. |
| `type` (« Crise focale ») | `type` (`FOCAL`) | Libellé inconnu : `OTHER`. |
| `trigger` (« Stress ») | `triggers` (`{STRESS}`) ; « Aucun identifié » : liste vide | Libellé inconnu : `{OTHER}`. |
| `duration` | `durationSeconds`, déjà rempli par la migration de l'issue #26 | Texte illisible : `null` (non précisée). |

Changements d'heure : une heure inexistante (02:30 le dernier dimanche de mars) est lue avec le décalage d'avant le changement et s'affiche donc 03:30 ; une heure ambiguë (02:30 le dernier dimanche d'octobre) est la seconde occurrence. C'est la règle de PostgreSQL, reproduite par `zonedDateTimeToInstant` ([`lib/time-zone.ts`](../lib/time-zone.ts)).

La conversion est idempotente : elle ne touche que les lignes dont une valeur structurée est `NULL` et ne remplace jamais une valeur présente. Les anciennes colonnes ne sont pas modifiées : aucune donnée n'est perdue, et les cas non convertis restent lisibles dans leur forme d'origine.

#### Vérifier la conversion

Le script [`scripts/verifier-crises.mjs`](../prisma/scripts/verifier-crises.mjs) recalcule, pour chaque crise qui a encore ses anciennes colonnes, les valeurs attendues avec le code de l'application (`convertLegacySeizure`, `parseDurationSeconds`), les compare aux valeurs stockées et affiche : le nombre de crises, la répartition par type avant (libellés) et après (codes), le nombre de cas non convertis tels quels pour chaque règle, et les lignes divergentes ou pas encore converties. Il n'affiche que des compteurs et des identifiants, jamais de contenu médical. La base est toujours indiquée explicitement par `VERIFY_DATABASE_URL` :

```bash
# Sur une copie de la base (branche Neon créée depuis la prod), après migrate deploy
VERIFY_DATABASE_URL="postgresql://…" npm run prisma:verifier-crises
# Écrit la valeur de l'application sur les lignes divergentes ou pas encore converties
VERIFY_DATABASE_URL="postgresql://…" npm run prisma:verifier-crises -- --corriger
```

Code de sortie `1` s'il reste des lignes divergentes (sans `--corriger`), `0` sinon. `--corriger` ne touche jamais une crise modifiée par la nouvelle application.

#### Déploiement en production

1. Créer une branche Neon depuis la production, y lancer `prisma migrate deploy` puis `npm run prisma:verifier-crises` : 0 ligne divergente attendue ; noter les cas non convertis.
2. Lancer `prisma migrate deploy` sur la production, puis fusionner la PR (déploiement du nouveau code).
3. Juste après le déploiement, relancer `npm run prisma:verifier-crises -- --corriger` sur la production : il convertit les crises éventuellement ajoutées par l'ancien code entre les deux étapes (sans cela, elles restent invisibles dans l'application).

#### Retour arrière

Le nouveau code peut être retiré sans toucher au schéma : l'ancien code fonctionne sur les colonnes ajoutées.

1. Lancer [`scripts/retour-arriere-crises.sql`](../prisma/scripts/retour-arriere-crises.sql) sur la base : il remplit les anciennes colonnes des crises créées ou modifiées par la nouvelle application (heure locale dans leur fuseau, libellés, durée en texte), sans toucher aux autres ni aux colonnes structurées.

   ```bash
   npx prisma db execute --file prisma/scripts/retour-arriere-crises.sql
   ```

2. Redéployer l'ancien code.

Limites de l'ancien format : une crise avec plusieurs déclencheurs ne garde que le premier dans `trigger`, et l'ancien code n'affiche ni les notes ni le fuseau (ils restent en base). Pour revenir ensuite au nouveau code, relancer `npm run prisma:verifier-crises -- --corriger` après son déploiement : les crises ajoutées ou modifiées par l'ancien code entre-temps sont reconverties.

Ne jamais exécuter l'étape 3 (suppression des anciennes colonnes) tant qu'un retour arrière reste envisagé.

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
- les colonnes restent en camelCase, sans `@map` (exception temporaire : les anciennes colonnes des crises, voir [`Seizure`](#seizure)) ;
- en SQL brut, les noms sont entre guillemets doubles : `"Seizure"`, `"durationSeconds"`, `"user"`.

## Workflow recommandé

1. Modifier [`schema.prisma`](../prisma/schema.prisma).
2. Exécuter `prisma format` et `prisma validate`.
3. Créer une migration avec un nom explicite.
4. Vérifier la migration générée.
5. Régénérer le client Prisma.
6. Tester l'application avec `npm run build`.
7. Déployer les migrations avec `prisma migrate deploy`.

Les migrations doivent être commitées avec le schéma. Elles constituent l'historique reproductible de la structure de la base.

## Environnement local (issue #115)

Le développement ne demande aucun compte Neon. [`../compose.dev.yaml`](../compose.dev.yaml) lance PostgreSQL 17 sur `127.0.0.1:5432` avec deux bases : `epilepsie` (développement) et `epilepsie_test` (tests d'intégration et e2e), créée par [`dev/create-test-database.sql`](../prisma/dev/create-test-database.sql) à la création du volume.

```bash
cp .env.development.example .env
cp .env.test.example .env.test
npm run db:up      # démarre la base
npm run db:setup   # migrate deploy sur les deux bases, puis données fictives
```

- [`scripts/setup-dev.ts`](../prisma/scripts/setup-dev.ts) refuse toute URL qui ne désigne pas la machine locale (`127.0.0.1`, `localhost`, `::1`) et n'utilise que `prisma migrate deploy` (non destructif). La base de test est ignorée si `DATABASE_URL_TEST` n'est pas locale.
- [`scripts/seed-dev.ts`](../prisma/scripts/seed-dev.ts) crée le compte `dev@example.com` / `dev-password-local-only` (via `ensureDevUser`, comme le bouton « Connexion de développement ») et remplace ses crises, rendez-vous et traitements par le jeu **fictif** de [`scripts/dev-seed-data.ts`](../prisma/scripts/dev-seed-data.ts) : environ une crise tous les huit jours sur six mois, trois rendez-vous, deux traitements et leurs prises de la semaine. Les dates suivent le jour d'exécution. Relançable : seules les données de ce compte sont remplacées.
- Les utilisateurs fictifs des statistiques globales restent générés par les outils de `/statistiques-globales` (`ENABLE_DEV_LOGIN=true`).
- Repartir de zéro : `docker compose -f compose.dev.yaml down -v`, puis `npm run db:up` et `npm run db:setup`.
- « Can't reach database server at localhost:5432 » alors que `docker ps` montre la base `(healthy)` : remplacer `localhost` par `127.0.0.1` dans `DATABASE_URL`, `DATABASE_URL_UNPOOLED` (`.env`) et `DATABASE_URL_TEST` (`.env.test`). La base n'écoute qu'en IPv4, et sur certains Windows `localhost` désigne d'abord `::1` (IPv6). Les modèles `.env*.example` utilisent déjà `127.0.0.1`.
- Les nouvelles migrations se créent comme d'habitude avec `npx prisma migrate dev --name …` sur la base locale ; `npm run db:setup` les applique ensuite à la base de test.

## Données et sécurité

- La base utilise PostgreSQL : Neon en production et en CI, un conteneur Docker en développement local (voir ci-dessous).
- L'application se connecte avec `DATABASE_URL`, les migrations avec `DATABASE_URL_UNPOOLED`.
- Les tests d'intégration et E2E utilisent une base séparée, `DATABASE_URL_TEST` (fichier `.env.test`), qui ne doit jamais être la base réelle.
- Ne jamais commiter une URL de connexion contenant un secret.
- Les requêtes de crises doivent toujours filtrer sur `userId` côté serveur.
- Toute migration destructive doit être vérifiée et validée avant exécution. `prisma migrate reset`, `db push --force-reset` et `db push --accept-data-loss` ne doivent jamais être lancées sans confirmation explicite.
