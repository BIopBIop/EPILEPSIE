# Feature Account

Cette feature gère la page privée `/compte` : affichage des informations du compte, export des données personnelles au format JSON et suppression définitive du compte.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| [`actions.ts`](../features/account/actions.ts) | Server Actions `exportMyData` et `deleteMyAccount`. |
| [`export-data.ts`](../features/account/export-data.ts) | `buildAccountExport` : construit l'export à partir d'une liste blanche de champs. |
| [`ExportButton.tsx`](../features/account/ExportButton.tsx) | Client Component : appelle `exportMyData` et télécharge `mes-donnees-AAAA-MM-JJ.json`. |
| [`DeleteAccountForm.tsx`](../features/account/DeleteAccountForm.tsx) | Client Component : fenêtre de confirmation ([`Dialog`](../components/ui/Dialog.tsx)) avec saisie du mot de passe. |

## Route associée

| Route | Fichier | Accès |
| --- | --- | --- |
| `/compte` | [`app/compte/page.tsx`](../app/compte/page.tsx) | Privé. Le [`proxy.ts`](../proxy.ts) vérifie la présence du cookie, la page revérifie la session côté serveur. |

## Export des données

- `exportMyData` vérifie la session et lit uniquement les données de l'utilisateur connecté : profil, crises et fiche d'urgence.
- `buildAccountExport` copie seulement des champs autorisés. Les sessions, les comptes Better Auth (mot de passe hashé), les tokens et les `userId` internes ne figurent jamais dans le fichier.
- Le fichier JSON est généré dans le navigateur à partir de la réponse de la Server Action.

## Suppression du compte

- La suppression est activée dans Better Auth (`user.deleteUser.enabled`) dans [`features/auth/auth.ts`](../features/auth/auth.ts).
- `deleteMyAccount(password)` appelle `auth.api.deleteUser` : Better Auth vérifie le mot de passe de l'utilisateur de la session, puis supprime l'utilisateur, ses sessions et ses comptes.
- Les crises et la fiche d'urgence sont supprimées en cascade (`onDelete: Cascade` dans [`prisma/schema.prisma`](../prisma/schema.prisma)).
- En cas d'échec, le message reste volontairement générique (« Mot de passe incorrect. »).
- Après la suppression, une navigation complète vers `/` vide l'état du navigateur.

## Tests

| Fichier | Couverture |
| --- | --- |
| [`export-data.test.ts`](../features/account/export-data.test.ts) | Liste blanche de l'export, absence de champs sensibles. |
| [`cascade.integration.test.ts`](../features/account/cascade.integration.test.ts) | Suppression en cascade des crises et de la fiche d'urgence sur la base de test. |
| [`e2e/compte.spec.ts`](../e2e/compte.spec.ts) | Redirection des visiteurs et isolation de l'export et de la suppression entre deux comptes. |

## Bonnes pratiques

- Ne jamais accepter un identifiant utilisateur venant du navigateur.
- Toute nouvelle table liée à l'utilisateur doit être ajoutée à l'export (liste blanche) et supprimée en cascade.
