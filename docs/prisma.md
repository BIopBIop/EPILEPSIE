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
   └─ 20261206120000_add_appointments/
      └─ migration.sql
```

| Migration | Contenu |
| --- | --- |
| `20261123231953_init` | Table `Seizure`. |
| `20261123233924_add_auth` | Tables Better Auth (`user`, `session`, `account`, `verification`) et relation avec les crises. |
| `20261126034408_add_emergency_card` | Table `EmergencyCard` (une fiche par utilisateur). |
| `20261204120000_add_rate_limits` | Tables `rateLimit` (Better Auth) et `ActionRateLimit` (Server Actions). |
| `20261205120000_add_username` | Colonnes facultatives `username` (unique) et `displayUsername` sur `user`, pour l'inscription par identifiant. |
| `20261206120000_add_appointments` | Table `Appointment` (rendez-vous médicaux), index `[userId, date]`, suppression en cascade avec l'utilisateur. |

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

- date et heure ;
- type de crise ;
- durée ;
- déclencheur ;
- utilisateur propriétaire ;
- date de création.

Un index est défini sur `userId` et `date` pour accélérer l'affichage du calendrier personnel.

### `Appointment`

Stocke un rendez-vous médical d'un utilisateur : date et heure locales (`AAAA-MM-JJ`, `HH:MM`), type, professionnel ou établissement, adresse, description, notes personnelles, questions à poser, observations après la consultation et délai de rappel choisi (`reminder` : `none`, `24h`, `48h` ou `7d`, enregistré mais pas encore envoyé).

Un index est défini sur `userId` et `date`. Les écritures passent par [`features/appointments/actions.ts`](../features/appointments/actions.ts), filtrées par l'utilisateur de la session.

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
