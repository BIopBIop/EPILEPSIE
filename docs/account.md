# Feature Account

Cette feature gère la page privée « Gestion du compte » (`/parametres/compte`) : informations du compte, modification du nom, changement du mot de passe, déconnexion, export des données personnelles au format JSON et suppression définitive du compte.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| [`actions.ts`](../features/account/actions.ts) | Server Actions `exportMyData`, `updateMyProfile`, `changeMyPassword` et `deleteMyAccount`, type `ActionResult`. |
| [`validate.ts`](../features/account/validate.ts) | `validateName` et `validatePasswordChange` : validation partagée par le serveur (référence) et les formulaires. |
| [`export-data.ts`](../features/account/export-data.ts) | `buildAccountExport` : construit l'export à partir d'une liste blanche de champs. |
| [`ProfileForm.tsx`](../features/account/ProfileForm.tsx) | Client Component : modification du nom affiché. |
| [`ChangePasswordForm.tsx`](../features/account/ChangePasswordForm.tsx) | Client Component : mot de passe actuel, nouveau mot de passe et confirmation. |
| [`ExportButton.tsx`](../features/account/ExportButton.tsx) | Client Component : appelle `exportMyData` et télécharge `mes-donnees-AAAA-MM-JJ.json`. |
| [`DeleteAccountForm.tsx`](../features/account/DeleteAccountForm.tsx) | Client Component : fenêtre de confirmation ([`Dialog`](../components/ui/Dialog.tsx)) avec saisie du mot de passe. |

Le bouton de déconnexion de la page est [`SignOutButton`](../features/auth/SignOutButton.tsx), partagé avec la barre de navigation.

## Route associée

| Route | Fichier | Accès |
| --- | --- | --- |
| `/parametres/compte` | [`app/parametres/compte/page.tsx`](../app/parametres/compte/page.tsx) | Privé. Le [`proxy.ts`](../proxy.ts) vérifie la présence du cookie sur `/parametres/*`, la page revérifie la session côté serveur. |
| `/compte` | Redirection permanente dans [`next.config.ts`](../next.config.ts) | Ancienne adresse, redirigée vers `/parametres/compte`. |

La page est accessible uniquement depuis le lien « Gestion du compte » du [menu de l'image utilisateur](../components/layout/UserMenu.tsx) : la barre de navigation n'a pas de lien direct.

## Contenu de la page

| Section | Contenu |
| --- | --- |
| Informations du compte | Adresse e-mail, nom affiché et date de création (fuseau `Europe/Paris`). |
| Modifier mes informations | Nom affiché (1 à 50 caractères, sans caractère de contrôle). L'adresse e-mail n'est pas modifiable. |
| Sécurité | Changement du mot de passe avec vérification de l'ancien. |
| Session | Bouton « Me déconnecter ». |
| Exporter mes données | Téléchargement JSON. |
| Supprimer mon compte | Confirmation dans une fenêtre, avec mot de passe. |

Chaque formulaire affiche une confirmation (`role="status"`) ou une erreur (`role="alert"`) en texte, pas seulement en couleur.

## Sécurité des opérations

- Chaque Server Action appelle `requireSession()` : sans session valide, elle lève `Non connecté` avant toute lecture ou écriture.
- Les opérations passent par Better Auth avec les en-têtes de la requête : elles portent toujours sur l'utilisateur de la session. Aucun `userId` ni email venant du navigateur n'est lu.
- Les entrées sont revalidées côté serveur par [`validate.ts`](../features/account/validate.ts), même si le formulaire les a déjà contrôlées.
- Les réponses (`ActionResult`) ne contiennent qu'un statut et un message lisible : ni objet utilisateur, ni session, ni détail technique.
- Les Server Actions de Next.js refusent les requêtes d'une autre origine (protection CSRF).

## Modification du nom

- `updateMyProfile({ name })` valide le nom puis appelle `auth.api.updateUser` avec ce seul champ.
- La page est revalidée et rafraîchie pour afficher le nouveau nom.

## Changement du mot de passe

- `changeMyPassword({ currentPassword, newPassword })` valide les longueurs (8 à 128 caractères) et refuse un nouveau mot de passe identique à l'ancien.
- `auth.api.changePassword` vérifie l'ancien mot de passe, puis `auth.api.revokeOtherSessions` déconnecte les autres appareils. La session courante et son cookie restent inchangés.
- L'option `revokeOtherSessions: true` de `changePassword` n'est pas utilisée : elle recrée aussi la session courante, alors que la page réaffichée dans la réponse de la Server Action lit encore l'ancien cookie dans `headers()`. L'utilisateur était alors redirigé vers `/connexion`.
- En cas d'échec, le message reste générique (« Mot de passe actuel incorrect. »).
- La confirmation du nouveau mot de passe est contrôlée dans le formulaire.
- Le mot de passe du compte de développement (`dev@example.com`) ne peut pas être modifié : `devLogin` en dépend.

## Export des données

- `exportMyData` vérifie la session et lit uniquement les données de l'utilisateur connecté : profil, crises et fiche d'urgence.
- `buildAccountExport` copie seulement des champs autorisés. Les sessions, les comptes Better Auth (mot de passe hashé), les tokens et les `userId` internes ne figurent jamais dans le fichier.
- Le fichier JSON est généré dans le navigateur à partir de la réponse de la Server Action.

## Suppression du compte

- La suppression est activée dans Better Auth (`user.deleteUser.enabled`) dans [`features/auth/auth.ts`](../features/auth/auth.ts).
- Rien n'est supprimé au premier clic : une fenêtre de confirmation demande le mot de passe.
- `deleteMyAccount(password)` appelle `auth.api.deleteUser` : Better Auth vérifie le mot de passe de l'utilisateur de la session, puis supprime l'utilisateur, ses sessions et ses comptes.
- Les crises et la fiche d'urgence sont supprimées en cascade (`onDelete: Cascade` dans [`prisma/schema.prisma`](../prisma/schema.prisma)).
- En cas d'échec, le message reste volontairement générique (« Mot de passe incorrect. »).
- Après la suppression, une navigation complète vers `/` vide l'état du navigateur.

## Tests

| Fichier | Couverture |
| --- | --- |
| [`validate.test.ts`](../features/account/validate.test.ts) | Règles de validation du nom et du changement de mot de passe. |
| [`actions.test.ts`](../features/account/actions.test.ts) | Session obligatoire, champs injectés ignorés, appels Better Auth et messages d'erreur génériques. |
| [`ProfileForm.test.tsx`](../features/account/ProfileForm.test.tsx) | Confirmation, erreur de validation et erreur serveur. |
| [`ChangePasswordForm.test.tsx`](../features/account/ChangePasswordForm.test.tsx) | Libellés, confirmation différente, mot de passe trop court, succès et erreur serveur. |
| [`DeleteAccountForm.test.tsx`](../features/account/DeleteAccountForm.test.tsx) | Confirmation obligatoire, annulation et mot de passe refusé. |
| [`export-data.test.ts`](../features/account/export-data.test.ts) | Liste blanche de l'export, absence de champs sensibles. |
| [`account-settings.integration.test.ts`](../features/account/account-settings.integration.test.ts) | Base de test et vrai Better Auth : refus sans session, modification du nom, changement du mot de passe, révocation des autres sessions, suppression et isolation entre deux comptes. |
| [`cascade.integration.test.ts`](../features/account/cascade.integration.test.ts) | Suppression en cascade des crises et de la fiche d'urgence sur la base de test. |
| [`e2e/compte.spec.ts`](../e2e/compte.spec.ts) | Redirection des visiteurs, ancienne adresse, accès par le menu, nom, mot de passe, déconnexion, isolation de l'export et de la suppression entre deux comptes. |

## Bonnes pratiques

- Ne jamais accepter un identifiant utilisateur venant du navigateur.
- Toute nouvelle table liée à l'utilisateur doit être ajoutée à l'export (liste blanche) et supprimée en cascade.
- Toute nouvelle opération du compte doit vérifier la session, valider ses entrées côté serveur et renvoyer un `ActionResult` sans donnée sensible.
