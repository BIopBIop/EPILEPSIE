# Feature Auth

Cette feature regroupe l'inscription, la connexion, la vérification de l'adresse email, la réinitialisation du mot de passe, la session utilisateur et la connexion de développement.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| [`auth.ts`](../features/auth/auth.ts) | Configuration serveur de Better Auth : adaptateur Prisma, email/mot de passe, vérification d'email, réinitialisation, suppression de compte, limite de débit et garde du compte de développement. |
| [`auth-client.ts`](../features/auth/auth-client.ts) | Client Better Auth utilisé côté navigateur. |
| [`AuthForm.tsx`](../features/auth/AuthForm.tsx) | Formulaire client partagé par `/connexion` (`mode="signin"`) et `/inscription` (`mode="signup"`). |
| [`ForgotPasswordForm.tsx`](../features/auth/ForgotPasswordForm.tsx) | Demande d'un lien de réinitialisation. |
| [`ResetPasswordForm.tsx`](../features/auth/ResetPasswordForm.tsx) | Saisie du nouveau mot de passe à partir du token reçu par email. |
| [`SignOutButton.tsx`](../features/auth/SignOutButton.tsx) | Bouton de déconnexion partagé par la barre de navigation et la page « Gestion du compte » : `authClient.signOut()` puis navigation complète vers `/`. |
| [`StartCalendarButton.tsx`](../features/auth/StartCalendarButton.tsx) | Bouton de l'accueil : accès au calendrier si connecté, sinon choix entre connexion et inscription. |
| [`dev-login-config.ts`](../features/auth/dev-login-config.ts) | `DEV_USER_EMAIL`, `isDevLoginEnabled` et `isDevAccountBlocked`. |
| [`dev-login.ts`](../features/auth/dev-login.ts) | Server Action `devLogin` : crée si besoin, vérifie et connecte le compte de développement. |
| [`DevLoginButton.tsx`](../features/auth/DevLoginButton.tsx) | Bouton « Connexion de développement » affiché sur `/connexion`. |
| [`dev-account-guard.ts`](../features/auth/dev-account-guard.ts) | Middleware Better Auth qui refuse le compte de développement en production. |

## Routes associées

| Route | Utilisation |
| --- | --- |
| `/connexion` | Connexion avec email et mot de passe, lien « mot de passe oublié » et bouton de développement si activé. |
| `/inscription` | Création d'un compte, avec lien vers la politique de confidentialité. |
| `/mot-de-passe-oublie` | Demande de réinitialisation du mot de passe. |
| `/reinitialiser-mot-de-passe?token=...` | Choix d'un nouveau mot de passe. Sans token, affiche un message et un lien de relance. |
| `/api/auth/[...all]` | Point d'entrée HTTP de Better Auth. |

## Fonctionnement

- Mot de passe de 8 caractères minimum.
- L'adresse email doit être vérifiée avant la première connexion (`requireEmailVerification`). Le lien est envoyé à l'inscription et renvoyé lors d'une tentative de connexion d'un compte non vérifié. `AuthForm` affiche alors un message dédié (réponse HTTP 403).
- Après vérification, l'utilisateur est connecté automatiquement. Après inscription ou connexion, il est redirigé vers `/calendrier`.
- Le lien de réinitialisation est valable 1 heure. Le message affiché est identique que le compte existe ou non.
- Les emails sont envoyés par [`lib/email.ts`](../lib/email.ts) (Resend) sans attendre la réponse, pour ne pas révéler l'existence d'un compte par le temps de réponse.
- Côté client, la session est lue avec `authClient.useSession()`. Côté serveur, elle est vérifiée avec `auth.api.getSession({ headers })`.
- La suppression de compte est activée ici (`user.deleteUser`) et utilisée par la feature [`account`](../features/account/README.md).

## Limite de débit

`rateLimit` limite les requêtes HTTP vers `/api/auth/*` par adresse IP et par route. Les compteurs sont stockés en base (`storage: "database"`, table `rateLimit`) : un stockage en mémoire ne serait pas partagé entre les instances serverless.

- Connexion (`/sign-in/*`) : 5 requêtes par minute, la suivante reçoit une réponse `429`.
- Inscription, changement de mot de passe ou d'email : 3 requêtes par 10 s (règle par défaut de Better Auth).
- Demande de réinitialisation et renvoi de l'email de vérification : 3 requêtes par minute (règle par défaut).
- Autres routes : 100 requêtes par minute.

La limite est désactivée seulement avec `next dev` (développement local et tests e2e). Les appels serveur `auth.api.*` (Server Actions) n'y passent pas. L'IP est lue dans `x-forwarded-for` ; derrière un proxy qui ajoute sa propre adresse, configurer `advanced.ipAddress.trustedProxies`. Le tableau complet des limites est dans [`docs/API.md`](./API.md#limites-de-débit-et-de-volume).

## Connexion de développement

- Disponible seulement si `NODE_ENV !== "production"` et `ENABLE_DEV_LOGIN=true`.
- Le compte `dev@example.com` est créé si besoin et son email est marqué comme vérifié.
- La vérification est faite côté serveur dans `devLogin`, pas seulement dans l'affichage du bouton.
- En production, `dev-account-guard.ts` refuse ce compte sur la connexion, l'inscription et la demande de réinitialisation (erreur 401 générique).

## Configuration requise

```env
DATABASE_URL=...
BETTER_AUTH_SECRET=...
BETTER_AUTH_URL=http://localhost:3000
RESEND_API_KEY=...
EMAIL_FROM=...
ENABLE_DEV_LOGIN=false
```

Sans `RESEND_API_KEY` ou `EMAIL_FROM`, aucun email n'est envoyé et l'échec est journalisé sans adresse ni lien. Ne jamais commiter les valeurs réelles de `.env`.

## Tests

| Fichier | Couverture |
| --- | --- |
| [`AuthForm.test.tsx`](../features/auth/AuthForm.test.tsx) | Champs selon le mode, appels Better Auth, erreurs et état de chargement. |
| [`DevLoginButton.test.tsx`](../features/auth/DevLoginButton.test.tsx) | Appel de `devLogin`, redirection et gestion d'erreur. |
| [`dev-login.test.ts`](../features/auth/dev-login.test.ts), [`dev-login-config.test.ts`](../features/auth/dev-login-config.test.ts) | Activation selon l'environnement et création du compte de développement. |
| [`dev-account-guard.test.ts`](../features/auth/dev-account-guard.test.ts) | Refus du compte de développement en production. |
| [`SignOutButton.test.tsx`](../features/auth/SignOutButton.test.tsx) | Fermeture de la session puis navigation complète vers `/`. |
| [`rate-limit.integration.test.ts`](../features/auth/rate-limit.integration.test.ts) | 10 connexions échouées depuis la même IP : 5 réponses `401` puis `429`, compteurs stockés en base. |
| [`e2e/comptes.spec.ts`](../e2e/comptes.spec.ts) | Email non vérifié, connexion, déconnexion et mauvais mot de passe. |
| [`e2e/dev-login.spec.ts`](../e2e/dev-login.spec.ts), [`e2e/reinitialisation-mot-de-passe.spec.ts`](../e2e/reinitialisation-mot-de-passe.spec.ts) | Bouton de développement et page de réinitialisation. |

## Bonnes pratiques

- Ne pas importer `auth` (serveur) dans un Client Component, ni `authClient` dans un Server Component.
- Ne pas faire confiance à un identifiant utilisateur envoyé par le navigateur : récupérer la session côté serveur.
- Vérifier la session avant toute lecture ou modification de données personnelles.
- Ne jamais afficher ni journaliser les mots de passe, les tokens ou les liens envoyés par email.
