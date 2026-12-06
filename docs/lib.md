# Dossier `lib`

Le dossier `lib` contient les modules d'infrastructure partagés par plusieurs parties de l'application. Il ne contient pas les composants React ni la logique propre à une feature.

## Arborescence

```text
lib/
├─ README.md
├─ prisma.ts       # Client Prisma partagé (adaptateur Neon ou pg selon l'URL)
├─ database-driver.ts # Choix du pilote (neon/pg) et détection d'une base locale
├─ database-driver.test.ts
├─ email.ts        # Envoi d'emails avec Resend
├─ email.test.ts
├─ rate-limit.ts   # Limite de débit des Server Actions, stockée en base
├─ rate-limit.test.ts
├─ rate-limit.integration.test.ts
├─ action-result.ts # Type de résultat unique des Server Actions (importable côté client)
├─ action-result.test.ts
├─ run-action.ts   # Conversion des erreurs inattendues en code « internal »
├─ run-action.test.ts
├─ time-zone.ts    # Instant <-> date et heure locales dans un fuseau IANA (sans import)
├─ time-zone.test.ts
├─ i18n/           # Langues : dictionnaires fr/en, détection, dates et nombres (voir i18n/README.md)
└─ theme/          # Thème clair ou sombre : choix mémorisé, script anti-flash, useTheme (voir theme/README.md)
```

## Langues (`i18n/`)

Le dossier [`i18n/`](../lib/i18n/) rend l'interface multilingue (français par défaut, anglais complet). Il fournit `getI18n()` pour les Server Components, `useI18n()` pour les Client Components, les dictionnaires `messages/fr.ts` et `messages/en.ts`, la détection de la langue (cookie `langue`, puis langue du navigateur) et l'affichage des dates et nombres selon la langue.

Tout le fonctionnement, la traduction des messages d'erreur et la procédure pour **ajouter une langue** sont décrits dans [`i18n/README.md`](../lib/i18n/README.md).

## Thème (`theme/`)

Le dossier [`theme/`](../lib/theme/) gère le thème clair (par défaut) et le thème sombre : attribut `data-theme` sur `<html>`, choix mémorisé dans le `localStorage`, script exécuté avant le premier affichage pour éviter le flash du mauvais thème, et hook `useTheme()` pour les Client Components. Les composants n'utilisent que les classes `dark:` de Tailwind, qui suivent ce choix.

Fonctionnement, choix techniques et repères de couleurs : [`theme/README.md`](../lib/theme/README.md).

## Client Prisma

Le fichier [`prisma.ts`](../lib/prisma.ts) expose une instance partagée de `PrismaClient` configurée avec l'adaptateur adapté à la base :

| `DATABASE_URL` | Pilote | Cas d'usage |
| --- | --- | --- |
| Hôte en `*.neon.tech` | `PrismaNeon` (`@prisma/adapter-neon`, WebSocket) | Production, base de test de la CI. |
| Tout autre hôte (`localhost`…) | `PrismaPg` (`@prisma/adapter-pg`, TCP standard) | PostgreSQL local de [`compose.dev.yaml`](../compose.dev.yaml), autre hébergeur. |

Le pilote serverless de Neon ne parle qu'au proxy de Neon : il ne sait pas joindre un PostgreSQL classique, d'où ce choix fait par [`database-driver.ts`](../lib/database-driver.ts) (`selectDatabaseDriver`). `DATABASE_DRIVER=neon` ou `pg` force le choix (domaine personnalisé, proxy). Le même module fournit `isLocalDatabaseUrl`, garde-fou des scripts de données fictives (`prisma/scripts/seed-dev.ts`, `setup-dev.ts`) et `e2e/db.ts` choisit son pilote de la même façon.

```ts
import { prisma } from "@/lib/prisma";
```

La connexion utilise la variable d'environnement `DATABASE_URL`. Le client généré est importé depuis [`../app/generated/prisma/`](../app/generated/prisma/), un dossier produit automatiquement par Prisma.

### Singleton en développement

En développement, Next.js recharge régulièrement les modules pendant le hot reload. Le client est donc conservé sur `globalThis` afin d'éviter de créer trop de connexions à la base de données. En production, une instance classique est utilisée.

### Utilisation côté serveur

Prisma doit être utilisé uniquement dans du code serveur : Server Components, Server Actions ou routes API.

```ts
import { prisma } from "@/lib/prisma";

const seizures = await prisma.seizure.findMany({
  where: { userId },
  orderBy: [{ date: "asc" }, { time: "asc" }],
});
```

Ne pas importer `prisma` dans un Client Component ou dans un module envoyé au navigateur.

## Envoi d'emails

Le fichier [`email.ts`](../lib/email.ts) envoie les emails transactionnels (vérification d'adresse, réinitialisation du mot de passe) avec [Resend](https://resend.com/). Il est utilisé par [`features/auth/auth.ts`](../features/auth/auth.ts), qui écrit l'objet et le texte dans la langue de l'utilisateur (voir [`features/auth/email-i18n.ts`](../features/auth/email-i18n.ts)).

| Fonction | Rôle |
| --- | --- |
| `sendEmail({ to, subject, text })` | Envoie un email texte. Si `RESEND_API_KEY` ou `EMAIL_FROM` manque : en développement (`NODE_ENV=development`, `npm run dev`), écrit l'email dans le terminal ; sinon lève une erreur. Lève aussi une erreur si Resend refuse l'envoi. |
| `sendEmailInBackground(mail, label)` | Lance l'envoi sans l'attendre. Un échec est journalisé, jamais remonté. |

**Mode développement (issue #115).** Sans Resend configuré, `npm run dev` écrit chaque email (destinataire, objet, texte avec le lien de vérification ou de réinitialisation) dans son terminal au lieu d'échouer : on peut s'inscrire avec une adresse fictive et cliquer sur le lien. Ce mode dépend uniquement de `NODE_ENV=development`, donc jamais actif en production (`next start`, Docker) ni dans les tests unitaires. Le lien contient un jeton, mais il ne concerne que des comptes de développement et reste sur la machine du développeur.

Règles de sécurité :

- l'envoi en arrière-plan évite de révéler l'existence d'un compte par le temps de réponse ;
- les journaux masquent les URLs et les adresses email (`[lien masqué]`, `[adresse masquée]`) ;
- seul un message texte est journalisé, jamais l'objet erreur ni sa stack ;
- `label` doit être un texte fixe écrit dans le code, jamais une donnée utilisateur.

Pendant les tests E2E, `RESEND_API_KEY` et `EMAIL_FROM` sont vidés : aucun vrai email n'est envoyé.

## Limite de débit des Server Actions

Le fichier [`rate-limit.ts`](../lib/rate-limit.ts) compte les appels d'une action par utilisateur dans la table `ActionRateLimit`.

```ts
import { consumeRateLimit } from "@/lib/rate-limit";
import { fail } from "@/lib/action-result";

if (!(await consumeRateLimit(userId, "addSeizure", { max: 30, windowSeconds: 60 }))) {
  return fail("rate_limited");
}
```

- Fenêtre fixe : le compteur repart à 1 quand la fenêtre est écoulée.
- Une seule requête SQL lit et met à jour le compteur, avec l'horloge de la base : le résultat reste correct avec des appels simultanés et plusieurs instances serverless.
- `userId` doit venir de la session serveur. Les compteurs sont supprimés en cascade avec le compte.
- Les valeurs des limites restent dans la feature concernée (`features/*/limits.ts`).

## Résultat des Server Actions

Le fichier [`action-result.ts`](../lib/action-result.ts) définit le type unique renvoyé par les Server Actions du calendrier et de la fiche d'urgence. Il n'a aucune dépendance serveur : les Client Components peuvent l'importer.

```ts
type ActionResult<T = null> =
  | { ok: true; data: T }
  | { ok: false; error: { code: ActionErrorCode; message: string } };
```

- Codes : `unauthenticated`, `invalid_input`, `not_found`, `rate_limited`, `limit_reached`, `internal`.
- `ok(data)` et `fail(code, message?)` construisent le résultat. Sans message, `fail` utilise le message français générique de `ACTION_ERROR_MESSAGES`. Les messages restent en français côté serveur ; les composants les traduisent à l'affichage avec `error(message)` de `lib/i18n` (section `errors` des dictionnaires).
- `firstIssueMessage(error)` renvoie le premier message d'une erreur Zod, avec un repli générique.

Le fichier [`run-action.ts`](../lib/run-action.ts) exporte `runAction(nom, corps)`, qui enveloppe le corps d'une Server Action : toute erreur levée (Prisma, réseau, bug) devient `fail("internal")`. Le journal contient uniquement le nom de l'action et le type de l'erreur (`name` et `code` Prisma), jamais son message ni les entrées, qui peuvent contenir des données médicales.

```ts
export async function deleteSeizure(id: string): Promise<ActionResult> {
  return runAction("deleteSeizure", async () => {
    const userId = await sessionUserId();
    if (!userId) return fail("unauthenticated");
    return removeSeizure(prismaSeizureRepository, userId, id);
  });
}
```

## Variables d'environnement

```env
DATABASE_URL=postgresql://...
DATABASE_DRIVER=      # facultatif : neon ou pg, déduit de l'URL sinon
RESEND_API_KEY=...
EMAIL_FROM=...
```

Les vraies valeurs de `.env` ne doivent jamais être commitées. Utiliser [`../.env.example`](../.env.example) pour documenter les variables nécessaires sans exposer de secrets.

## Génération du client

Après une modification du schéma Prisma, régénérer le client avec :

```bash
npx prisma generate
```

Ne pas modifier manuellement le contenu de [`../app/generated/prisma/`](../app/generated/prisma/).

## Organisation du code

Ajouter un fichier dans `lib` lorsqu'il s'agit d'un utilitaire technique ou d'une intégration partagée, par exemple :

- un client de base de données ;
- un client d'API externe ;
- une configuration d'infrastructure ;
- un utilitaire sans interface utilisateur.

La logique métier spécifique à une feature doit rester dans [`../features/`](../features/). Les composants d'interface partagés restent dans [`../components/`](../components/).
