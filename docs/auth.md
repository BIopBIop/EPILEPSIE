# Feature Auth

Cette feature regroupe l'inscription (avec un email ou un simple identifiant), la connexion, la vérification de l'adresse email, la réinitialisation du mot de passe, la session utilisateur et la connexion de développement.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| [`auth.ts`](../features/auth/auth.ts) | Configuration serveur de Better Auth : adaptateur Prisma, email/mot de passe, plugin `username`, vérification d'email, réinitialisation, suppression de compte, limite de débit, hook `before` (compte de développement, adresse factice), hook `after` (cookie de langue à la connexion), champ `locale` du compte et hook de base qui vérifie d'office les comptes sans email. |
| [`email-i18n.ts`](../features/auth/email-i18n.ts) | `emailLocale` (langue du compte, sinon de la requête) et `localizedEmail` (objet et texte des emails dans cette langue). |
| [`auth-client.ts`](../features/auth/auth-client.ts) | Client Better Auth utilisé côté navigateur, avec `usernameClient()` (`signIn.username`, `isUsernameAvailable`). |
| [`AuthCard.tsx`](../features/auth/AuthCard.tsx) | `AuthCard` (carte centrée : pictogramme, titre h1, description, contenu, pied) et `AuthScreen` (fond des écrans) : gabarit commun de `/connexion`, `/inscription`, `/mot-de-passe-oublie` et `/reinitialiser-mot-de-passe`. |
| [`AuthForm.tsx`](../features/auth/AuthForm.tsx) | Formulaire client partagé par `/connexion` (`mode="signin"`, champ « Identifiant ou email ») et `/inscription` (`mode="signup"`, choix « Avec un identifiant » / « Avec un email »). |
| [`username.ts`](../features/auth/username.ts) | Règles partagées serveur et navigateur : longueur, caractères et mots réservés de l'identifiant, domaine de l'adresse factice (`isPlaceholderEmail`, `visibleEmail`) et traduction des erreurs Better Auth (`authErrorMessage`). |
| [`username-signup.ts`](../features/auth/username-signup.ts) | `withPlaceholderEmail` : ajoute l'adresse factice à une inscription par identifiant et refuse une adresse factice envoyée par le navigateur. `assertEmailChangeAllowed` : réserve `/change-email` aux comptes sans email. Serveur uniquement. |
| [`ForgotPasswordForm.tsx`](../features/auth/ForgotPasswordForm.tsx) | Demande d'un lien de réinitialisation. |
| [`ResetPasswordForm.tsx`](../features/auth/ResetPasswordForm.tsx) | Saisie du nouveau mot de passe à partir du token reçu par email. |
| [`SignOutButton.tsx`](../features/auth/SignOutButton.tsx) | Bouton de déconnexion partagé par le menu utilisateur et la page « Gestion du compte » : `authClient.signOut()` puis navigation complète vers `/`. |
| [`StartCalendarButton.tsx`](../features/auth/StartCalendarButton.tsx) | Boutons de l'accueil : « Ouvrir mon calendrier » si connecté, sinon « Commencer mon calendrier » (inscription) et « J'ai un compte » (connexion). |
| [`dev-login-config.ts`](../features/auth/dev-login-config.ts) | `DEV_USER_EMAIL`, `isDevLoginEnabled` et `isDevAccountBlocked`. |
| [`dev-login.ts`](../features/auth/dev-login.ts) | Server Action `devLogin` : refuse hors développement, puis `ensureDevUser` et connexion du compte de développement. |
| [`dev-user.ts`](../features/auth/dev-user.ts) | `DEV_USER` (identifiants publics du compte de développement) et `ensureDevUser` : crée si besoin le compte, le marque vérifié et renvoie son id. Sans `"use server"` (jamais un endpoint) ; partagé par `devLogin` et le script de données fictives `prisma/scripts/seed-dev.ts`. |
| [`DevLoginButton.tsx`](../features/auth/DevLoginButton.tsx) | Bouton « Connexion de développement » affiché sur `/connexion`. |
| [`dev-account-guard.ts`](../features/auth/dev-account-guard.ts) | `assertNotDevAccount`, appelée par le hook `before` de `auth.ts` : refuse le compte de développement en production. |

## Routes associées

| Route | Utilisation |
| --- | --- |
| `/connexion` | Connexion avec un identifiant ou un email (même champ) et le mot de passe, lien « mot de passe oublié » et bouton de développement si activé. |
| `/inscription` | Création d'un compte avec un identifiant ou avec un email, avec lien vers la politique de confidentialité. |
| `/mot-de-passe-oublie` | Demande de réinitialisation du mot de passe. |
| `/reinitialiser-mot-de-passe?token=...` | Choix d'un nouveau mot de passe. Sans token, affiche un message et un lien de relance. |
| `/api/auth/[...all]` | Point d'entrée HTTP de Better Auth. |

## Fonctionnement

- Mot de passe de 8 caractères minimum.
- Pour un compte inscrit avec un email, l'adresse doit être vérifiée avant la première connexion (`requireEmailVerification`). Le lien est envoyé à l'inscription et renvoyé lors d'une tentative de connexion d'un compte non vérifié. `AuthForm` affiche alors un message dédié (réponse HTTP 403).
- Après vérification, l'utilisateur est connecté automatiquement. Après inscription ou connexion, il est redirigé vers `/calendrier`.
- Le lien de réinitialisation est valable 1 heure. Le message affiché est identique que le compte existe ou non.
- Les emails sont envoyés par [`lib/email.ts`](../lib/email.ts) (Resend) sans attendre la réponse, pour ne pas révéler l'existence d'un compte par le temps de réponse.
- Côté client, la session est lue avec `authClient.useSession()`. Côté serveur, elle est vérifiée avec `auth.api.getSession({ headers })`.
- La suppression de compte est activée ici (`user.deleteUser`) et utilisée par la feature [`account`](../features/account/README.md).
- Le changement d'email (`user.changeEmail`) est activé uniquement pour qu'un compte sans email en ajoute un depuis la feature [`account`](../features/account/README.md#ajout-dune-adresse-e-mail) : le hook `before` (`assertEmailChangeAllowed`) refuse `/change-email` (`403`) pour un compte qui a déjà un vrai email.

## Inscription avec un identifiant

Deux façons de s'inscrire coexistent : **identifiant + mot de passe** (choix par défaut, sans email ni vérification) et **email + mot de passe** (avec vérification).

- Better Auth exige un email par compte. Pour une inscription par identifiant, `AuthForm` envoie `signUp.email` avec `email: ""` et `username` ; le hook `before` de `auth.ts` (`withPlaceholderEmail`) remplace l'email vide par une adresse factice `<uuid>@no-email.invalid`, générée côté serveur. Une adresse `@no-email.invalid` envoyée par le navigateur est refusée (400).
- Le hook de base `user.create.before` marque ces comptes comme vérifiés : ils sont utilisables tout de suite. `AuthForm` ouvre ensuite la session avec `signIn.username` puis va sur `/calendrier`.
- L'adresse factice n'est jamais affichée (`visibleEmail` renvoie `null`) ni exportée, et aucun email n'y est envoyé (`sendVerificationEmail` et `sendResetPassword` l'ignorent). Le domaine `.invalid` est réservé (RFC 2606) : il ne peut recevoir aucun message.
- Règles de l'identifiant : 3 à 30 caractères, lettres sans accent, chiffres, `.`, `-`, `_`, commençant par une lettre ou un chiffre, mots réservés refusés (`admin`, `support`…). Il est enregistré en minuscules (`username`) : la casse ne compte pas. La forme saisie est gardée dans `displayUsername`.
- À l'inscription, la disponibilité est vérifiée en direct (`isUsernameAvailable`, 400 ms après la dernière frappe) et un identifiant pris est refusé avec un message clair (`USERNAME_IS_ALREADY_TAKEN`).
- À la connexion, un `@` dans le champ désigne un email (`signIn.email`), sinon un identifiant (`signIn.username`). Les erreurs d'identifiant affichent un message générique « Identifiant ou mot de passe incorrect. ».
- Sans email, le mot de passe ne peut pas être réinitialisé : l'avertissement est affiché à l'inscription et sur la page « Gestion du compte ». Un email peut être ajouté plus tard depuis cette page ; il n'est enregistré qu'après le clic sur le lien envoyé à la nouvelle adresse. La suppression de compte fonctionne de la même façon (confirmation par mot de passe, cascade Prisma).

## Limite de débit

`rateLimit` limite les requêtes HTTP vers `/api/auth/*` par adresse IP et par route. Les compteurs sont stockés en base (`storage: "database"`, table `rateLimit`) : un stockage en mémoire ne serait pas partagé entre les instances serverless.

- Connexion (`/sign-in/*`) : 5 requêtes par minute, la suivante reçoit une réponse `429`.
- Inscription (`/sign-up/email`) : 10 requêtes par heure, puisque l'inscription par identifiant n'a plus la barrière de l'email.
- Vérification de disponibilité (`/is-username-available`) : 30 requêtes par minute.
- Changement de mot de passe ou ajout d'email (`/change-email`) : 3 requêtes par 10 s (règle par défaut de Better Auth). L'ajout d'email depuis la page du compte passe par une Server Action limitée à 5 demandes par heure et par utilisateur.
- Demande de réinitialisation et renvoi de l'email de vérification : 3 requêtes par minute (règle par défaut).
- Autres routes : 100 requêtes par minute.

La limite est désactivée seulement avec `next dev` (développement local et tests e2e). Les appels serveur `auth.api.*` (Server Actions) n'y passent pas. L'IP est lue dans `x-forwarded-for` ; derrière un proxy qui ajoute sa propre adresse, configurer `advanced.ipAddress.trustedProxies`. Le tableau complet des limites est dans [`docs/API.md`](./API.md#limites-de-débit-et-de-volume).

## Connexion de développement

- Disponible seulement si `NODE_ENV !== "production"` et `ENABLE_DEV_LOGIN=true`.
- Le même garde-fou (`isDevLoginEnabled`) active les outils de test des statistiques globales (feature `community-stats`).
- Le compte `dev@example.com` est créé si besoin et son email est marqué comme vérifié.
- La vérification est faite côté serveur dans `devLogin`, pas seulement dans l'affichage du bouton.
- En cas d'échec, `devLogin` renvoie un `ActionResult` et le bouton affiche la cause sous lui : base arrêtée (« lance `npm run db:up` ») ou base sans tables (« lance `npm run db:setup` »). Les messages sont dans `dev-login-config.ts`, traduits dans la section `errors` de `en.ts`. Le terminal de `npm run dev` n'affiche que le type et le code de l'erreur (`[devLogin] échec : PrismaClientKnownRequestError (ECONNREFUSED)`).
- Le bouton ne fonctionne que si la page est ouverte depuis `localhost`, `127.0.0.1` ou une adresse de `DEV_ALLOWED_ORIGINS` (`allowedDevOrigins` dans `next.config.ts`). Depuis une autre adresse, Next.js bloque ses fichiers de développement : le bouton s'affiche mais le clic n'a aucun effet.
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

## Langue

- Les formulaires (`AuthForm`, `ForgotPasswordForm`, `ResetPasswordForm`…) lisent leurs textes avec `useI18n()` et traduisent les messages d'erreur de Better Auth et de `username.ts` avec `error(message)` : ces messages restent produits en français.
- Le compte a un champ `locale` (`additionalFields`, `input: false`) : le navigateur ne peut pas l'écrire, seule l'action `changeLanguage` de la feature `account` le fait.
- Le hook `after` pose le cookie `langue` après une connexion réussie quand le compte a une langue enregistrée : la langue choisie suit l'utilisateur sur un nouvel appareil.
- Les emails de vérification et de réinitialisation sont écrits dans la langue du compte, sinon dans celle de la requête (cookie `langue`, puis `Accept-Language`), sinon en français (`email-i18n.ts`).

## Tests

| Fichier | Couverture |
| --- | --- |
| [`AuthForm.test.tsx`](../features/auth/AuthForm.test.tsx) | Champ unique de connexion (email ou identifiant), inscription par identifiant ou email, vérification en direct, erreurs traduites et état de chargement. |
| [`username.test.ts`](../features/auth/username.test.ts), [`username-signup.test.ts`](../features/auth/username-signup.test.ts) | Règles de l'identifiant, adresse factice jamais affichée, refus d'une adresse factice venue du navigateur, `/change-email` réservé aux comptes sans email. |
| [`username.integration.test.ts`](../features/auth/username.integration.test.ts) | Inscription par identifiant via le handler HTTP : compte vérifié d'office, connexion insensible à la casse, identifiant pris ou réservé refusé, crises supprimées avec le compte, inscription par email toujours à vérifier, ajout d'un email enregistré seulement après le lien puis connexion par email, `/change-email` refusé aux comptes avec email. |
| [`DevLoginButton.test.tsx`](../features/auth/DevLoginButton.test.tsx) | Appel de `devLogin`, redirection et gestion d'erreur. |
| [`dev-login.test.ts`](../features/auth/dev-login.test.ts), [`dev-login-config.test.ts`](../features/auth/dev-login-config.test.ts) | Activation selon l'environnement et création du compte de développement. |
| [`dev-account-guard.test.ts`](../features/auth/dev-account-guard.test.ts) | Refus du compte de développement en production. |
| [`SignOutButton.test.tsx`](../features/auth/SignOutButton.test.tsx) | Fermeture de la session puis navigation complète vers `/`. |
| [`rate-limit.integration.test.ts`](../features/auth/rate-limit.integration.test.ts) | 10 connexions échouées depuis la même IP : 5 réponses `401` puis `429`, compteurs stockés en base. |
| [`e2e/comptes.spec.ts`](../e2e/comptes.spec.ts) | Email non vérifié, connexion, déconnexion et mauvais mot de passe. |
| [`e2e/inscription-identifiant.spec.ts`](../e2e/inscription-identifiant.spec.ts) | Inscription par identifiant jusqu'à `/calendrier`, avertissement, aucun faux email affiché, ajout d'un email depuis « Gestion du compte » (lien envoyé, adresse non enregistrée avant le clic), reconnexion en majuscules, identifiant déjà pris. |
| [`e2e/dev-login.spec.ts`](../e2e/dev-login.spec.ts), [`e2e/reinitialisation-mot-de-passe.spec.ts`](../e2e/reinitialisation-mot-de-passe.spec.ts) | Bouton de développement et page de réinitialisation. |

## Bonnes pratiques

- Ne pas importer `auth` (serveur) dans un Client Component, ni `authClient` dans un Server Component.
- Ne pas faire confiance à un identifiant utilisateur envoyé par le navigateur : récupérer la session côté serveur.
- Vérifier la session avant toute lecture ou modification de données personnelles.
- Ne jamais afficher ni journaliser les mots de passe, les tokens ou les liens envoyés par email.
