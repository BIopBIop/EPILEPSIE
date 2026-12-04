# API et échanges de données

## Route Better Auth

| Route | Méthodes | Rôle |
| --- | --- | --- |
| `/api/auth/[...all]` | `GET`, `POST` | Route catch-all gérée par Better Auth. |

Les handlers sont créés avec `toNextJsHandler(auth)` dans [`../app/api/auth/[...all]/route.ts`](../app/api/auth/[...all]/route.ts). Ils gèrent les opérations d'inscription, de connexion, de session et de déconnexion.

## Server Actions du calendrier

Les actions suivantes ne sont pas des endpoints REST publics. Elles sont appelées depuis le composant client via le mécanisme Server Actions de Next.js.

### `addSeizure`

Fichier : [`../features/calendar/actions.ts`](../features/calendar/actions.ts)

Entrée :

```ts
{
  date: string;
  time: string;
  type: string;
  duration: string;
  trigger: string;
}
```

Sortie :

```ts
{ ok: true; seizure: Seizure } | { ok: false; error: string }
```

Comportement :

1. vérifie la session ;
2. applique la limite de débit (30 appels par minute) ;
3. valide la date au format `AAAA-MM-JJ` ;
4. valide l'heure au format `HH:MM` ;
5. vérifie le type et le déclencheur dans les options autorisées ;
6. limite la durée à 50 caractères ;
7. refuse l'ajout si l'utilisateur a déjà 10 000 crises ;
8. associe la crise à l'utilisateur connecté ;
9. renvoie la crise créée.

Une entrée invalide lève une erreur. Une limite atteinte est **renvoyée** (`ok: false`) et non levée : Next.js masque le message des erreurs levées en production, et l'utilisateur doit voir pourquoi son enregistrement est refusé.

### `updateSeizure`

Entrée : `id: string` et le même objet que `addSeizure`. Même sortie que `addSeizure`.

L'action vérifie la session, applique sa propre limite de débit (30 appels par minute, compteur distinct de celui de l'ajout), valide les champs puis modifie uniquement la crise dont l'`id` et le `userId` correspondent.

### `deleteSeizure`

Entrée :

```ts
id: string
```

L'action vérifie la session puis supprime uniquement la crise dont l'`id` et le `userId` correspondent. Une requête provenant d'un autre utilisateur ne doit jamais pouvoir supprimer une crise.

## Server Action de la fiche d'urgence

### `saveEmergencyCard`

Fichier : [`../features/emergency/actions.ts`](../features/emergency/actions.ts). Entrée : `EmergencyCardData`. Sortie : `{ ok: true } | { ok: false; error: string }`.

L'action vérifie la session, applique la limite de débit (10 appels par minute), valide la longueur et le format des champs puis enregistre la fiche de l'utilisateur connecté (`upsert`).

## Limites de débit et de volume

Ces limites protègent la base contre les écritures en rafale (script, double-clic répété, compte compromis) et contre le remplissage illimité d'un compte. Elles sont toutes vérifiées côté serveur et stockées en base PostgreSQL : sur un hébergement serverless, chaque instance a sa propre mémoire, un compteur en mémoire ne serait donc pas partagé.

| Cible | Limite | Clé | Réponse en cas de dépassement |
| --- | --- | --- | --- |
| `addSeizure` | 30 appels par minute | utilisateur de la session | `{ ok: false, error: "Trop de demandes en peu de temps…" }` |
| `updateSeizure` | 30 appels par minute | utilisateur de la session | idem |
| `saveEmergencyCard` | 10 appels par minute | utilisateur de la session | idem |
| Crises par utilisateur | 10 000 au maximum | utilisateur de la session | `{ ok: false, error: "Limite de 10 000 crises atteinte…" }` |
| `/api/auth/sign-in/*` | 5 requêtes par minute | IP + route | HTTP `429` avec l'en-tête `X-Retry-After` |
| `/api/auth/sign-up/*`, `/change-password`, `/change-email` | 3 requêtes par 10 s (règle par défaut de Better Auth) | IP + route | HTTP `429` |
| `/api/auth/request-password-reset`, `/send-verification-email` | 3 requêtes par minute (règle par défaut de Better Auth) | IP + route | HTTP `429` |
| Autres routes `/api/auth/*` | 100 requêtes par minute | IP + route | HTTP `429` |

Détails :

- **Server Actions** : [`../lib/rate-limit.ts`](../lib/rate-limit.ts) utilise une fenêtre fixe dans la table `ActionRateLimit`. Une seule requête SQL (`INSERT … ON CONFLICT DO UPDATE … RETURNING`) incrémente ou réinitialise le compteur, ce qui reste correct avec des appels simultanés. Chaque appel compte, même invalide. Les compteurs sont supprimés en cascade avec le compte. Les valeurs sont dans [`../features/calendar/limits.ts`](../features/calendar/limits.ts) et [`../features/emergency/limits.ts`](../features/emergency/limits.ts).
- **Plafond de crises** : `addSeizure` compte les crises de l'utilisateur avant l'ajout. Des ajouts simultanés peuvent dépasser le plafond de quelques unités ; la limite de débit borne cet écart.
- **Better Auth** : `rateLimit` dans [`../features/auth/auth.ts`](../features/auth/auth.ts), `storage: "database"` (table `rateLimit`). Toutes les requêtes comptent, réussies ou non. La limite est active partout sauf avec `next dev` (`NODE_ENV=development`), donc hors développement local et tests e2e. Les appels serveur `auth.api.*` ne sont pas limités : seules les requêtes HTTP vers `/api/auth/*` le sont.
- **Adresse IP** : Better Auth lit `x-forwarded-for` et ne lui fait confiance que s'il contient une seule adresse, ce qui est normalement le cas sur Vercel. Derrière un autre proxy qui ajoute sa propre adresse, configurer `advanced.ipAddress.trustedProxies` ; sinon tous les visiteurs partagent un seul compteur.

## Server Actions du compte

Fichier : [`../features/account/actions.ts`](../features/account/actions.ts). Chaque action vérifie la session, n'agit que sur l'utilisateur de la session et renvoie `{ ok: true }` ou `{ ok: false, error }` (sauf `exportMyData`). Aucun identifiant utilisateur n'est lu dans l'entrée.

| Action | Entrée | Comportement |
| --- | --- | --- |
| `exportMyData` | aucune | Renvoie le profil, les crises et la fiche d'urgence selon une liste blanche de champs. |
| `updateMyProfile` | `{ name: string }` | Valide le nom (1 à 50 caractères, sans caractère de contrôle) puis appelle `auth.api.updateUser`. |
| `changeMyPassword` | `{ currentPassword: string; newPassword: string }` | Valide les longueurs (8 à 128), puis `auth.api.changePassword` vérifie l'ancien mot de passe et `auth.api.revokeOtherSessions` déconnecte les autres appareils en gardant la session courante. Erreur générique en cas d'échec. |
| `deleteMyAccount` | `password: string` | `auth.api.deleteUser` vérifie le mot de passe et supprime le compte ; crises et fiche d'urgence partent en cascade. |

## Données renvoyées au calendrier

Le calendrier reçoit uniquement les champs nécessaires à l'interface :

```ts
{
  id: string;
  date: string;
  time: string;
  type: string;
  duration: string;
  trigger: string;
}
```

Les secrets, mots de passe et données internes Better Auth ne sont jamais transmis au Client Component.

## Proxy de protection

Le fichier [`../proxy.ts`](../proxy.ts) contrôle la présence du cookie de session pour `/calendrier`, `/statistiques`, `/parametres/*` et `/urgence/modifier`. La vérification de sécurité complète reste faite côté serveur dans la page et les Server Actions : le proxy ne remplace pas le contrôle d'autorisation.

## Ajouter une nouvelle API

1. Déterminer si un Server Action suffit ou si une route HTTP est nécessaire.
2. Définir une entrée typée et la valider côté serveur.
3. Vérifier la session et le propriétaire des données.
4. Ne renvoyer que les champs nécessaires.
5. Ajouter la fonction dans [`functions.md`](./functions.md).
6. Mettre à jour le README de la feature concernée.
