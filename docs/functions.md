# Référence des fonctions du site

Ce document recense les fonctions nommées et les handlers principaux du dossier `SITE`. Les callbacks anonymes utilisés directement dans JSX, comme `onClick={() => ...}` et `onChange={(event) => ...}`, sont regroupés dans la description de leur composant plutôt que listés individuellement.

## Vue d'ensemble

| Domaine | Emplacement | Responsabilité |
| --- | --- | --- |
| Routes | [`app/`](../app/) | Rend les pages et compose les layouts Next.js. |
| Authentification | [`features/auth/`](../features/auth/) | Crée les clients Better Auth et gère les formulaires/session. |
| Calendrier | [`features/calendar/`](../features/calendar/) | Affiche, valide, ajoute, supprime et exporte les crises. |
| Rendez-vous | [`features/appointments/`](../features/appointments/) | Gère les rendez-vous médicaux, leur historique et le récapitulatif de consultation. |
| Traitements | [`features/medications/`](../features/medications/) | Gère les traitements, les prises, leur historique et les rappels affichés dans la page. |
| Statistiques globales | [`features/community-stats/`](../features/community-stats/) | Consentement, calcul quotidien anonymisé et page publique `/statistiques-globales`. |
| Information | [`features/information/`](../features/information/) | Affiche les associations, l'annuaire des centres spécialisés et la carte des neurologues (Annuaire Santé). |
| Interface partagée | [`components/layout/`](../components/layout/) | Navigation et pied de page. |
| Système de design | [`components/ui/`](../components/ui/) | Briques visuelles sans logique métier : boutons, cartes, champs, mise en page, calendrier mensuel, fenêtres. |
| Infrastructure | [`lib/`](../lib/) | Connexion partagée à Prisma (Neon ou PostgreSQL local), envoi des emails. |
| Langues | [`lib/i18n/`](../lib/i18n/) | Langue de la page, dictionnaires français et anglais, dates et nombres selon la langue. |
| Thème | [`lib/theme/`](../lib/theme/) | Thème clair ou sombre : choix mémorisé dans le navigateur, script anti-flash, hook `useTheme`. |
| Proxy | [`proxy.ts`](../proxy.ts) | Protège les pages privées (`/calendrier`, `/rendez-vous`, `/mes-traitements`, etc.) grâce au cookie de session et choisit la langue de la page. |

## Routes et pages

### `app/[locale]/layout.tsx`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| [`generateStaticParams`](../app/[locale]/layout.tsx:19) | 19 | Langues à prérendre (`fr`, `en`) : chaque page existe en une version par langue. |
| [`generateMetadata`](../app/[locale]/layout.tsx:23) | 23 | Titre (« Calendrier Épilepsie ») et description globale dans la langue de la page. |
| [`RootLayout`](../app/[locale]/layout.tsx:31) | 31 | Layout racine : `<html lang>` selon la langue avec les variables des polices (`inter.variable`, `lexend.variable`), script anti-flash du thème (`THEME_INIT_SCRIPT`) dans `<head>`, `I18nProvider`, `Navbar`, `<main className="flex-1">` et `Footer` (pied de page collé en bas). |

`app/[locale]` est le segment racine : le proxy y envoie chaque adresse sans changer l'URL visible (voir [`lib/i18n/README.md`](../lib/i18n/README.md)). Les polices Inter (texte) et Lexend (titres) sont chargées par `next/font/google` : servies par le site lui-même (aucune requête vers Google pendant la navigation, compatible avec la CSP `font-src 'self'`), elles sont exposées en variables `--font-inter` et `--font-lexend` utilisées par `app/globals.css`.

### `app/[locale]/not-found.tsx` et `app/[locale]/[...rest]/page.tsx`

| Fonction | Rôle |
| --- | --- |
| `NotFound` | Page 404 traduite, affichée dans le layout et la langue du visiteur : pictogramme, titre, texte et bouton de retour à l'accueil (`ButtonLink`). |
| `CatchAllPage` | Reçoit toute adresse sans page et appelle `notFound()`. `instant = false` : rien à valider pour la navigation instantanée. |

Les pages ont chacune un `generateMetadata` qui lit le titre dans le dictionnaire (`getI18n`).

### `app/[locale]/page.tsx`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| [`HomePage`](../app/[locale]/page.tsx:29) | 29 | Accueil : bandeau (pastille, titre, introduction, `StartCalendarButton`) et calendrier de démonstration (`SeizureCalendar mode="demo"` dans une région nommée), section « Avec un compte » (4 `FeatureCard`, constante `FEATURES`), section « Sans compte » (4 `LinkCard`, constante `RESOURCES`), puis `EmergencyGuide`. |

### Pages statiques

| Fonction | Ligne | Fichier | Rôle |
| --- | ---: | --- | --- |
| [`AboutPage`](../app/[locale]/about/page.tsx:25) | 25 | `app/[locale]/about/page.tsx` | Page de présentation : but du site, engagements (`VALUES`, cartes `FeatureCard`), avertissement médical, liens vers le code source et `/contact`. `generateMetadata` renvoie le titre et `t.about.intro` comme description. |
| [`ContactPage`](../app/[locale]/contact/page.tsx:31) | 31 | `app/[locale]/contact/page.tsx` | Page de contact : numéros d'urgence, moyens de contact externes sur GitHub (`CHANNELS`, construits depuis `SOURCE_CODE_URL`), avertissement sur les issues publiques, lien vers `/confidentialite`, cartes vers `/associations` et `/annuaire`. Aucun formulaire. |
| [`ConnexionPage`](../app/[locale]/connexion/page.tsx:6) | 6 | `app/[locale]/connexion/page.tsx` | Affiche `AuthForm` en mode connexion dans `AuthScreen`, avec `DevLoginButton` en développement. |
| [`InscriptionPage`](../app/[locale]/inscription/page.tsx:4) | 4 | `app/[locale]/inscription/page.tsx` | Affiche `AuthForm` en mode inscription dans `AuthScreen`. |
| [`MotDePasseOubliePage`](../app/[locale]/mot-de-passe-oublie/page.tsx:4) | 4 | `app/[locale]/mot-de-passe-oublie/page.tsx` | Affiche `ForgotPasswordForm` dans `AuthScreen`. |
| [`ReinitialiserMotDePassePage`](../app/[locale]/reinitialiser-mot-de-passe/page.tsx:31) | 31 | `app/[locale]/reinitialiser-mot-de-passe/page.tsx` | `ResetPasswordContent` (8) affiche `ResetPasswordForm`, ou une `AuthCard` avec une alerte et un lien vers une nouvelle demande si le lien est invalide. |
| [`AssociationsPage`](../app/[locale]/associations/page.tsx:13) | 13 | `app/[locale]/associations/page.tsx` | Gabarit `Page` : associations groupées par pays (`CountrySections` + `AssociationCard`). |
| [`AnnuairePage`](../app/[locale]/annuaire/page.tsx:15) | 15 | `app/[locale]/annuaire/page.tsx` | Gabarit `Page` : `LinkCard` vers la carte des neurologues, puis annuaires officiels et centres spécialisés groupés par pays (`CountrySections` + `DirectoryCard`). |
| [`NeurologuesPage`](../app/[locale]/annuaire/neurologues/page.tsx:106) | 106 | `app/[locale]/annuaire/neurologues/page.tsx` | Gabarit `Page` : encadré « en exercice ne veut pas dire disponible », contenu dépendant de l'URL dans `<Suspense>`, puis `Panel` « Source des données » (Annuaire Santé en lien, date d'extraction, Licence Ouverte, source des contours, demande de correction via `/contact`). `NeurologistsContent` (48) lit les filtres (`parseFilters`), calcule les comptages et affiche `RegionMap`, `RegionList`, puis la section `#resultats` (titre de la région, nombre de résultats, `NeurologistFiltersForm`, la page courante de `NeurologistList` découpée par `paginate` avec `ResultsPagination`, ou `EmptyState`), ou un avertissement pour une région inconnue. `ExternalLink` (35) : lien externe en nouvel onglet annoncé. Rien n'est enregistré. |
| [`TraitementsPage`](../app/[locale]/traitements/page.tsx:14) | 14 | `app/[locale]/traitements/page.tsx` | Gabarit `Page` : fiches `TreatmentCard`, alerte d'aperçu de développement ; `notFound()` en production tant qu'une fiche n'est pas relue. |
| [`ArticlesPage`](../app/[locale]/articles/page.tsx:14) | 14 | `app/[locale]/articles/page.tsx` | Gabarit `Page` : grille d'`ArticleCard`, alerte si une source n'a pas répondu, `EmptyState` sans article. |
| [`UrgencePage`](../app/[locale]/urgence/page.tsx:53) | 53 | `app/[locale]/urgence/page.tsx` | `EmergencyContent` (15) : fiche vierge et `LoginPrompt` pour un visiteur, sa fiche et le bouton « Modifier » pour un utilisateur connecté (lecture filtrée par `session.user.id`) ; puis `EmergencyGuide` (masqué à l'impression). |

### `app/[locale]/calendrier/page.tsx`

| Fonction | Ligne | Exécution | Rôle |
| --- | ---: | --- | --- |
| [`PersonalCalendar`](../app/[locale]/calendrier/page.tsx:16) | 16 | Serveur | Vérifie la session, charge les crises (`listSeizures`) et les rendez-vous (`listAppointments`) de l'utilisateur. Transmet au calendrier les rendez-vous réduits à date, heure et type (`CalendarAppointment`), la date du jour (`localNow`) et le mois en cours ; affiche à côté `UpcomingAppointments` (3 prochains, filtrés par `isUpcoming`) et en dessous `ConsentPrompt` (tant qu'elle est sans réponse). |
| [`CalendrierPage`](../app/[locale]/calendrier/page.tsx:56) | 56 | Serveur | Gabarit `Page` de `/calendrier` et état de chargement `Suspense`. |

`PersonalCalendar` doit toujours passer `session.user.id` aux fonctions de lecture.

### `app/[locale]/rendez-vous/page.tsx`

| Fonction | Ligne | Exécution | Rôle |
| --- | ---: | --- | --- |
| [`PersonalAppointments`](../app/[locale]/rendez-vous/page.tsx:19) | 19 | Serveur | Vérifie la session, charge les rendez-vous (`listAppointments`) et les crises (`listSeizures`) de l'utilisateur, ne transmet au navigateur que leur date, heure, type et déclencheurs, calcule `localNow()` et rend `AppointmentCalendar`. |
| [`RendezVousPage`](../app/[locale]/rendez-vous/page.tsx:43) | 43 | Serveur | Gabarit `Page` de `/rendez-vous` (titre, introduction) et état de chargement `Suspense`. |

### `app/[locale]/mes-traitements/page.tsx`

| Fonction | Ligne | Exécution | Rôle |
| --- | ---: | --- | --- |
| [`PersonalMedications`](../app/[locale]/mes-traitements/page.tsx:20) | 20 | Serveur | Vérifie la session, calcule `localNow()`, charge les traitements (`listMedications`) et les prises des `INTAKE_HISTORY_DAYS` derniers jours (`listIntakesFrom`) de l'utilisateur, puis rend `MedicationTracker`. |
| [`MesTraitementsPage`](../app/[locale]/mes-traitements/page.tsx:45) | 45 | Serveur | Gabarit `Page` de la page `/mes-traitements`, son avertissement (le suivi ne remplace ni la prescription ni l'avis médical) et son état de chargement `Suspense`. |

### `app/[locale]/parametres/compte/page.tsx`

| Fonction | Ligne | Exécution | Rôle |
| --- | ---: | --- | --- |
| [`AccountContent`](../app/[locale]/parametres/compte/page.tsx:28) | 28 | Serveur | Vérifie la session, redirige vers `/connexion` sans session, affiche les informations du compte (identifiant s'il existe, email ou « Aucune » pour une adresse factice, nom, date de création), la section « Ajouter une adresse e-mail » pour un compte sans email, les sections « Langue » et « Thème » (`ThemeToggle` avec libellé visible), les formulaires de la feature `account` et la section « Statistiques globales anonymisées » (choix actuel lu par `getStatsConsent`, `ConsentInfo`, `ConsentForm`). |
| [`GestionComptePage`](../app/[locale]/parametres/compte/page.tsx:117) | 117 | Serveur | Gabarit `Page` de `/parametres/compte` et état de chargement `Suspense`. Chaque section est un `Panel` (titre h2, ids conservés : `infos-compte`, `langue`, `theme`, `securite`, `statistiques-globales`…). |

L'ancienne adresse `/compte` est redirigée vers `/parametres/compte` par `redirects()` dans [`next.config.ts`](../next.config.ts).

### `app/[locale]/statistiques/page.tsx`

| Fonction | Ligne | Exécution | Rôle |
| --- | ---: | --- | --- |
| [`PersonalStats`](../app/[locale]/statistiques/page.tsx:13) | 13 | Serveur | Vérifie la session, charge les crises de l'utilisateur (`listSeizures`), rend `StatsDashboard`, l'invitation `ConsentPrompt` (sans réponse) et un lien vers `/statistiques-globales`. |
| [`StatistiquesPage`](../app/[locale]/statistiques/page.tsx:36) | 36 | Serveur | Gabarit `Page` de `/statistiques` et état de chargement `Suspense`. |

### `app/[locale]/statistiques-globales/page.tsx`

| Fonction | Ligne | Exécution | Rôle |
| --- | ---: | --- | --- |
| [`GlobalStats`](../app/[locale]/statistiques-globales/page.tsx:21) | 21 | Serveur | Lit les filtres de l'URL (`parseFilters`) et le dernier instantané (`getLatestSnapshot`), puis rend `CommunityStatsDashboard` ; message d'attente si aucun instantané n'existe. Affiche `DevStatsTools` si `isDevLoginEnabled()`. Ne lit jamais les tables des utilisateurs. |
| [`StatistiquesGlobalesPage`](../app/[locale]/statistiques-globales/page.tsx:37) | 37 | Serveur | Page publique `/statistiques-globales` (gabarit `Page`) : titre, avertissement (pas un avis médical) et `Suspense`. |

### `app/api/statistiques-globales/actualiser/route.ts`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| [`handle`](../app/api/statistiques-globales/actualiser/route.ts:10) | 10 | `503` sans `CRON_SECRET`, `401` sans `Authorization: Bearer <CRON_SECRET>` (`isAuthorizedRefresh`), sinon `refreshCommunityStats` avec `loadCommunityStatsInput` et `saveSnapshot` : `200` avec des compteurs, ou `500` avec un message générique (journal limité au type de l'erreur). |
| `GET` / `POST` | 32-33 | Alias de `handle` : `GET` pour Vercel Cron ([`vercel.json`](../vercel.json)), `POST` pour une relance manuelle. |

### `app/api/auth/[...all]/route.ts`

| Handler | Rôle |
| --- | --- |
| `GET` | Handler Better Auth généré pour les requêtes HTTP GET. |
| `POST` | Handler Better Auth généré pour les requêtes HTTP POST. |

Les deux handlers sont produits par `toNextJsHandler(auth)` et ne doivent pas être réimplémentés manuellement.

## Authentification

### `features/auth/auth.ts`

| Export | Rôle |
| --- | --- |
| `auth` | Instance serveur Better Auth configurée avec l'adaptateur Prisma PostgreSQL, l'authentification email/mot de passe, le plugin `username` (inscription et connexion par identifiant), un hook `before` (`assertNotDevAccount` puis `withPlaceholderEmail`), un hook `after` qui pose le cookie `langue` à la connexion quand le compte a une langue enregistrée, le champ additionnel `locale` (`input: false` : jamais reçu du navigateur), un hook de base `user.create.before` qui vérifie d'office les comptes à adresse factice, et la limite de débit stockée en base (5 connexions/min, 10 inscriptions/h, 30 vérifications d'identifiant/min par IP). Les emails sont écrits dans la langue de l'utilisateur (`localizedEmail`). Aucun email n'est envoyé à une adresse factice. |

### `features/auth/email-i18n.ts`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| [`emailLocale`](../features/auth/email-i18n.ts:7) | 7 | Langue d'un email : celle du compte (`user.locale`), sinon le cookie `langue` ou l'en-tête `Accept-Language` de la requête, sinon le français. |
| [`localizedEmail`](../features/auth/email-i18n.ts:17) | 17 | Objet et texte de l'email `resetPassword` ou `verifyEmail` dans la langue donnée, avec le nom et le lien. |

### `features/auth/auth-client.ts`

| Export | Rôle |
| --- | --- |
| `authClient` | Instance Better Auth utilisable dans les Client Components, avec `usernameClient()` (`signIn.username`, `isUsernameAvailable`). |

### `features/auth/username.ts`

Module sans import serveur, utilisé par `auth.ts`, `AuthForm`, la page du compte et l'export.

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| [`isPlaceholderEmail`](../features/auth/username.ts:22) | 22 | Vrai pour une adresse `@no-email.invalid` (compte inscrit avec un identifiant). |
| [`visibleEmail`](../features/auth/username.ts:27) | 27 | Email à afficher ou exporter : `null` pour une adresse factice. |
| [`isAllowedUsername`](../features/auth/username.ts:32) | 32 | Validateur du plugin `username` : caractères autorisés et mots réservés refusés. |
| [`usernameProblem`](../features/auth/username.ts:37) | 37 | Contrôle complet côté navigateur (longueur, caractères, mots réservés) : message en français ou `null`. |
| [`authErrorMessage`](../features/auth/username.ts:60) | 60 | Traduit en français les codes d'erreur Better Auth (identifiant pris, invalide, `429`…). |

Constantes exportées : `USERNAME_MIN_LENGTH` (3), `USERNAME_MAX_LENGTH` (30), `PLACEHOLDER_EMAIL_DOMAIN`.

### `features/auth/username-signup.ts`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| [`assertEmailChangeAllowed`](../features/auth/username-signup.ts:33) | 33 | Sur `/change-email` : refuse (`403`) un compte qui a déjà un vrai email et (`400`) une nouvelle adresse factice. Appelée par le hook `before` de `auth.ts` avec la session lue par `getSessionFromCtx`. |
| [`withPlaceholderEmail`](../features/auth/username-signup.ts:12) | 12 | Sur `/sign-up/email` : ajoute une adresse factice `<uuid>@no-email.invalid` à une inscription par identifiant sans email, refuse (400) une adresse factice envoyée par le navigateur, sinon renvoie `null`. |

### `features/auth/dev-account-guard.ts`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| [`assertNotDevAccount`](../features/auth/dev-account-guard.ts:8) | 8 | Appelée par le hook `before` de `auth.ts` : refuse le compte de développement en production sur la connexion, l'inscription et la demande de réinitialisation (401 générique). |

### `features/auth/dev-user.ts` et `features/auth/dev-login.ts`

| Fonction / export | Ligne | Rôle |
| --- | ---: | --- |
| `DEV_USER` | 10 | Compte de développement : `dev@example.com`, mot de passe public `dev-password-local-only` (refusé en production par `dev-account-guard.ts`). |
| [`ensureDevUser`](../features/auth/dev-user.ts:17) | 17 | Crée le compte de développement s'il n'existe pas (`auth.api.signUpEmail`), le marque vérifié et renvoie son id. Module sans `"use server"` : jamais exposé comme endpoint. Utilisé par `devLogin` et par `prisma/scripts/seed-dev.ts`. |
| [`devLogin`](../features/auth/dev-login.ts:26) | 26 | Server Action renvoyant un `ActionResult` : refuse si `isDevLoginEnabled()` est faux, appelle `ensureDevUser` puis connecte le compte. Une base arrêtée (`ECONNREFUSED`, `P1001`…) ou sans tables (`P2021`, `P2022`) donne un message qui indique la commande à lancer (`npm run db:up`, `npm run db:setup`) ; le journal ne contient que le type et le code de l'erreur. |

### `features/auth/AuthForm.tsx`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| [`AuthForm`](../features/auth/AuthForm.tsx:25) | 25 | Composant client partagé pour l'inscription et la connexion, présenté dans une `AuthCard` (champs `Field`/`Input`, choix de méthode `Fieldset`/`Choice`, messages `Alert`/`FormMessage`). |
| `handleUsernameChange` | 52 | Met à jour l'identifiant, le contrôle localement puis vérifie sa disponibilité (`isUsernameAvailable`) 400 ms après la dernière frappe, en ignorant les réponses périmées. |
| `signUpWithUsername` | 74 | Inscription sans email (`signUp.email` avec `email: ""` et `username`), puis ouverture de session avec `signIn.username`. |
| `signUpWithEmail` | 89 | Inscription avec email : affiche le message « Vérifie ta boîte mail ». |
| `signIn` | 95 | Connexion : `signIn.email` si le champ contient `@`, sinon `signIn.username` (message générique en cas d'échec). |
| `openCalendar` | 121 | Navigation complète vers `/calendrier`. |
| `handleSubmit` | 127 | Choisit l'inscription ou la connexion selon le mode et la méthode, gère l'état de chargement. |
| `chooseMethod` | 141 | Bascule entre « Avec un identifiant » et « Avec un email » et efface les messages. |

Le prop `mode` vaut `"signin"` ou `"signup"`. À l'inscription, la méthode par défaut est l'identifiant ; l'avertissement « pas de récupération possible sans email » est affiché dans ce cas.

### `features/auth/StartCalendarButton.tsx`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| [`StartCalendarButton`](../features/auth/StartCalendarButton.tsx:10) | 10 | Connecté : bouton « Ouvrir mon calendrier » (`/calendrier`). Visiteur : « Commencer mon calendrier » (`/inscription`) et « J'ai un compte » (`/connexion`). Espace réservé pendant le chargement de la session. |

Le composant utilise `authClient.useSession()`.

### `features/auth/AuthCard.tsx`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| [`AuthCard`](../features/auth/AuthCard.tsx:16) | 16 | Carte centrée des écrans d'authentification : pictogramme, titre h1, description, contenu, pied facultatif. |
| [`AuthScreen`](../features/auth/AuthCard.tsx:31) | 31 | Fond doux qui centre la carte (connexion, inscription, mot de passe oublié, nouveau mot de passe). |

### `features/auth/SignOutButton.tsx`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| [`SignOutButton`](../features/auth/SignOutButton.tsx:10) | 10 | Bouton de déconnexion partagé (props `label` et `className`, style secondaire et icône par défaut). Utilisé par le menu `UserMenu` et la page `/parametres/compte`. |
| `handleSignOut` | 15 | Appelle `authClient.signOut()` puis fait une navigation complète vers `/`. |

## Compte

### `features/account/actions.ts`

| Fonction | Ligne | Exécution | Rôle |
| --- | ---: | --- | --- |
| `ActionResult` | 21 | Type | `{ ok: true }` ou `{ ok: false; error: string }` : seule réponse renvoyée au navigateur. |
| `requireSession` | 26 | Serveur | Vérifie la session et lève `Non connecté` si elle est absente. |
| [`exportMyData`](../features/account/actions.ts:32) | 32 | Serveur | Lit le profil, les crises (`listSeizures`), les rendez-vous (`listAppointments`), les traitements (`listMedications`), toutes les prises (`listAllIntakes`), la fiche d'urgence et le choix pour les statistiques globales (`getStatsConsent`) de l'utilisateur connecté et renvoie l'export filtré par `buildAccountExport`. |
| [`updateMyProfile`](../features/account/actions.ts:56) | 56 | Serveur | Valide le nom puis le modifie avec `auth.api.updateUser`. Tout autre champ reçu est ignoré. |
| [`addMyEmail`](../features/account/actions.ts:75) | 75 | Serveur | Compte sans email uniquement : valide l'adresse, applique `ADD_EMAIL_RATE_LIMIT`, puis `auth.api.changeEmail` envoie un lien à la nouvelle adresse. L'email n'est enregistré qu'au clic. Réponse identique que l'adresse soit libre ou prise. |
| [`changeMyPassword`](../features/account/actions.ts:99) | 99 | Serveur | Valide les mots de passe, refuse le compte de développement, puis appelle `auth.api.changePassword` (vérification de l'ancien) et `auth.api.revokeOtherSessions` (autres appareils déconnectés, session courante conservée). |
| [`deleteMyAccount`](../features/account/actions.ts:136) | 136 | Serveur | Supprime le compte de la session après vérification du mot de passe par `auth.api.deleteUser`. Crises, rendez-vous, traitements, prises, fiche d'urgence et choix de participation aux statistiques globales partent en cascade. |
| [`changeLanguage`](../features/account/actions.ts:155) | 155 | Serveur | Refuse une langue non prise en charge, pose le cookie `langue` (un an, `httpOnly`) et, si une session existe, enregistre la langue dans `user.locale` du compte de la session uniquement. Utilisable sans être connecté. |

### `features/account/validate.ts`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| [`validateName`](../features/account/validate.ts:17) | 17 | Nom non vide après `trim`, 50 caractères maximum, sans caractère de contrôle. |
| [`validateEmail`](../features/account/validate.ts:33) | 33 | Adresse non vide après `trim`, en minuscules, 254 caractères maximum, format simple ; adresse factice `@no-email.invalid` refusée. |
| [`validatePasswordChange`](../features/account/validate.ts:45) | 45 | Ancien mot de passe présent, nouveau entre 8 et 128 caractères et différent de l'ancien. Ne renvoie que ces deux champs. |

Constantes exportées : `NAME_MAX_LENGTH`, `EMAIL_MAX_LENGTH`, `PASSWORD_MIN_LENGTH`, `PASSWORD_MAX_LENGTH`.

`features/account/limits.ts` exporte `ADD_EMAIL_RATE_LIMIT` (5 demandes par heure).

### Composants de la page

| Fonction | Ligne | Fichier | Rôle |
| --- | ---: | --- | --- |
| [`ProfileForm`](../features/account/ProfileForm.tsx:12) | 12 | `ProfileForm.tsx` | Formulaire du nom ; `handleSubmit` (21) valide, appelle `updateMyProfile`, affiche la confirmation ou l'erreur et rafraîchit la page. |
| [`AddEmailForm`](../features/account/AddEmailForm.tsx:13) | 13 | `AddEmailForm.tsx` | Formulaire d'ajout d'email (comptes sans email) ; `handleSubmit` (20) valide, appelle `addMyEmail` et affiche « un lien de confirmation vient d'y être envoyé ». |
| [`ChangePasswordForm`](../features/account/ChangePasswordForm.tsx:13) | 13 | `ChangePasswordForm.tsx` | Formulaire du mot de passe ; `handleSubmit` (26) contrôle la confirmation, appelle `changeMyPassword` et vide les champs après succès. |
| [`ExportButton`](../features/account/ExportButton.tsx:9) | 9 | `ExportButton.tsx` | `handleExport` (14) appelle `exportMyData` et télécharge le fichier JSON. |
| [`DeleteAccountForm`](../features/account/DeleteAccountForm.tsx:11) | 11 | `DeleteAccountForm.tsx` | Fenêtre de confirmation ; `handleConfirm` (24) appelle `deleteMyAccount` puis revient à `/`. |

## Calendrier et crises

### `features/calendar/actions.ts`

Couche « action » : session, limite de débit et conversion des erreurs. Toutes les actions renvoient un `ActionResult` ([`lib/action-result.ts`](../lib/action-result.ts)) et ne lèvent jamais d'erreur vers le navigateur.

| Fonction | Ligne | Exécution | Rôle |
| --- | ---: | --- | --- |
| `sessionUserId` | 18 | Serveur | Renvoie l'identifiant de l'utilisateur de la session serveur, ou `null`. |
| [`addSeizure`](../features/calendar/actions.ts:23) | 23 | Serveur | `unauthenticated` sans session, `rate_limited` au-delà de 30 appels/min, puis `createSeizure`. Renvoie `ActionResult<Seizure>`. |
| [`updateSeizure`](../features/calendar/actions.ts:35) | 35 | Serveur | Même contrôle (compteur distinct), puis `editSeizure`. Renvoie `ActionResult<Seizure>`, `not_found` si la crise n'appartient pas à l'utilisateur. |
| [`deleteSeizure`](../features/calendar/actions.ts:46) | 46 | Serveur | `unauthenticated` sans session, puis `removeSeizure`. Renvoie `ActionResult` (`data: null`) ou `not_found`. |

### `features/calendar/service.ts`

Logique métier sans Next.js ni Prisma : reçoit l'utilisateur de la session et un dépôt, testable sans base.

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| [`createSeizure`](../features/calendar/service.ts:20) | 20 | Valide avec `seizureInputSchema` (`invalid_input`), refuse au-delà de 10 000 crises (`limit_reached`), puis crée la crise. |
| [`editSeizure`](../features/calendar/service.ts:36) | 36 | Valide l'id et l'entrée, puis modifie la crise de l'utilisateur ; `not_found` si elle n'existe pas ou appartient à un autre, sans détail. |
| [`removeSeizure`](../features/calendar/service.ts:52) | 52 | Valide l'id puis supprime la crise de l'utilisateur ; `not_found` si aucune ne correspond. |

| Export | Rôle |
| --- | --- |
| `SeizureRepository` | Contrat d'accès aux données : `countByUser`, `create`, `updateOwned` (renvoie `null` si introuvable), `deleteOwned` (renvoie `false` si introuvable). |

### `features/calendar/repository.ts`

| Export / fonction | Ligne | Rôle |
| --- | ---: | --- |
| `SEIZURE_SELECT` | 11 | Colonnes lues : uniquement les champs structurés, jamais les anciennes colonnes `legacy*`. |
| `CONVERTED` | 24 | Filtre de lecture qui ignore une ligne pas encore convertie (écrite par l'ancien code après la migration). |
| `rowToSeizure` | 36 | Ligne Prisma → `Seizure` via `toSeizure`. |
| `CLEAR_LEGACY` | 46 | Remet à `null` les anciennes colonnes texte lors d'une modification (à retirer avec elles, étape 3 de l'issue #121). |
| `isRecordNotFound` | 55 | Reconnaît l'erreur Prisma `P2025` levée par `update` quand le filtre `id` + `userId` ne correspond à rien. |
| [`listSeizures`](../features/calendar/repository.ts:60) | 60 | Crises converties de l'utilisateur, triées par `occurredAt`. Utilisée par `/calendrier`, `/statistiques`, `/rendez-vous` et l'export du compte. |
| [`prismaSeizureRepository`](../features/calendar/repository.ts:69) | 69 | Implémentation Prisma de `SeizureRepository`, chaque requête filtrée par `userId`. |

### `features/calendar/schemas.ts`

| Export | Ligne | Rôle |
| --- | ---: | --- |
| `MAX_NOTES_LENGTH` | 13 | 500 caractères, comme la colonne `notes`. |
| [`seizureInputSchema`](../features/calendar/schemas.ts:18) | 18 | Schéma Zod partagé par le formulaire et le serveur : date existante et au plus 1 jour dans le futur, heure `HH:MM`, fuseau IANA valide, type parmi `SEIZURE_TYPES`, déclencheurs parmi `SEIZURE_TRIGGERS` (dédoublonnés et rangés), `durationSeconds` nombre entier de 1 à 86 400 ou `null` (une chaîne est refusée), notes de 500 caractères au plus (vides : `null`), champs inconnus retirés. Produit `occurredAt` avec `zonedDateTimeToInstant`. |
| `SeizureInput`, `SeizureData` | 62 | Entrée envoyée (date, heure et fuseau locaux, codes) et données normalisées à enregistrer (`occurredAt`, `timeZone`, `type`, `durationSeconds`, `triggers`, `notes`). |
| [`seizureIdSchema`](../features/calendar/schemas.ts:66) | 66 | Identifiant de crise : texte de 1 à 64 caractères. |

### `features/calendar/duration.ts`

Sans import, pour être utilisable par le formulaire, le schéma, les statistiques et le script de vérification de migration exécuté par Node seul.

| Export | Ligne | Rôle |
| --- | ---: | --- |
| `DEFAULT_DURATION` | 8 | « Non précisée ». |
| `MAX_DURATION_SECONDS`, `MAX_DURATION_MINUTES` | 11 | 86 400 s, soit 1 440 min (24 h). |
| `MINUTES_MAX_DIGITS`, `SECONDS_MAX_DIGITS` | 15 | Longueur des champs du formulaire : 4 chiffres pour les minutes, 2 pour les secondes. |
| [`formatSeconds`](../features/calendar/duration.ts:21) | 21 | Affiche un nombre de secondes en `"1 min 30 s"`, `"2 min"` ou `"45 s"`. |
| [`keepDigits`](../features/calendar/duration.ts:28) | 28 | Retire tout ce qui n'est pas un chiffre d'une saisie et la limite en longueur. Appelé à chaque frappe dans les champs de durée. |
| [`durationFromFields`](../features/calendar/duration.ts:38) | 38 | Champs « Minutes » et « Secondes » → secondes. Deux champs vides : `null`. Refuse lettres, secondes > 59, total nul et plus de 24 h, avec un message en français. |
| [`durationToFields`](../features/calendar/duration.ts:57) | 57 | Secondes → valeurs des deux champs, pour pré-remplir une modification. |
| [`durationLabel`](../features/calendar/duration.ts:67) | 67 | Texte affiché d'une durée : `formatSeconds`, ou le texte `notSpecified` pour `null` (« Non précisée » par défaut, traduit par l'appelant). Utilisé par le calendrier et le PDF. |
| [`parseDurationSeconds`](../features/calendar/duration.ts:76) | 76 | Lit une **ancienne** durée en texte libre (`"1 min 30 s"`, `"1,5 min"`) : `null` si illisible ou au-delà de 24 h. Sert uniquement à vérifier la migration `20261207120000_add_seizure_duration_seconds` (`npm run prisma:verifier-crises`), qui reproduit cette règle en SQL. |

### `features/calendar/seizure.ts`

| Export | Ligne | Rôle |
| --- | ---: | --- |
| `SeizureFields` | 6 | Valeurs structurées d'une crise (`occurredAt` en `Date`), telles que stockées ou produites par le schéma. |
| [`toSeizure`](../features/calendar/seizure.ts:17) | 17 | Valeurs structurées → `Seizure` : `occurredAt` en texte ISO, `date` et `time` locales calculées dans `timeZone`. |
| [`byOccurrence`](../features/calendar/seizure.ts:33) | 33 | Comparateur de tri par instant réel (`occurredAt`). |

### `features/calendar/legacy.ts`

Sans import à l'exécution : utilisé par le script de vérification exécuté par Node seul.

| Export | Ligne | Rôle |
| --- | ---: | --- |
| `LEGACY_TIME_ZONE` | 14 | `Europe/Paris`, fuseau des crises saisies avant l'issue #121. |
| `LEGACY_TYPE_CODES`, `LEGACY_TRIGGER_CODES` | 16 | Anciens libellés → codes (« Aucun identifié » → liste vide). |
| [`convertLegacySeizure`](../features/calendar/legacy.ts:64) | 64 | Convertit une crise de l'ancien format texte selon les règles de la migration `20261209120000_structure_seizures` et signale les cas non convertis tels quels (`issues` : date illisible remplacée par `createdAt`, type ou déclencheur inconnu remplacé par `OTHER`). Reçoit les fonctions de date (`isValidDate`, `toInstant`). |

### `features/calendar/options.ts`

| Export | Ligne | Rôle |
| --- | ---: | --- |
| `SEIZURE_TYPES`, `SeizureTypeCode` | 6 | Codes des types, identiques à l'énumération Prisma `SeizureType`. |
| `SEIZURE_TYPE_LABELS` | 9 | Libellés français des types. |
| `SEIZURE_TRIGGERS`, `SeizureTriggerCode` | 17 | Codes des déclencheurs, identiques à l'énumération Prisma `SeizureTrigger`. |
| `SEIZURE_TRIGGER_LABELS`, `NO_TRIGGER_LABEL` | 26 | Libellés français des déclencheurs ; « Aucun identifié » pour une liste vide. |
| `SeizureLabels`, `FRENCH_SEIZURE_LABELS` | 40 | Libellés des types, des déclencheurs et de « Aucun identifié » ; français par défaut, `t.seizure` du dictionnaire pour une autre langue. |
| [`seizureTypeLabel`](../features/calendar/options.ts:52) | 52 | Code → libellé du type, dans les libellés `labels` reçus (français par défaut). |
| [`triggerLabels`](../features/calendar/options.ts:57) | 57 | Codes → libellés ; `[labels.noTrigger]` (« Aucun identifié ») pour une liste vide. |
| [`formatTriggers`](../features/calendar/options.ts:65) | 65 | Libellés joints par des virgules (« Fatigue, Stress »). |
| [`normalizeTriggers`](../features/calendar/options.ts:73) | 73 | Retire les doublons et range les codes dans l'ordre de `SEIZURE_TRIGGERS`. |

### `features/calendar/validate-date.ts`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| [`isValidDateKey`](../features/calendar/validate-date.ts:12) | 12 | Vrai si la clé `AAAA-MM-JJ` désigne une date existante, année ≥ 1900. |
| [`isWithinFutureLimit`](../features/calendar/validate-date.ts:30) | 30 | Vrai si la date est au plus 1 jour dans le futur (tolérance de fuseau horaire). |

### `features/calendar/SeizureCalendar.tsx`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| [`SeizureCalendar`](../features/calendar/SeizureCalendar.tsx:60) | 60 | Composant client principal du calendrier, mode `demo` ou `personal`, même design dans les deux. Props facultatives : `appointments` (rendez-vous affichés dans la grille), `initialSelected`, `today`, `className` ; la démo s'ouvre sur `DEMO_START`. Grille `MonthCalendar`, légende des types du mois, détail du jour (rendez-vous puis crises, boutons icône « Modifier » / « Supprimer »), formulaire, export PDF, `ConfirmDialog`. Libellés dans la langue de la page (`useI18n`). |
| `seizuresOn` | 115 | Filtre les crises d'une journée (date locale) et les trie par heure. |
| `appointmentsOn` | 119 | Rendez-vous d'une journée triés par heure. |
| `changeMonth` | 129 | Change le mois affiché et réinitialise la sélection et le formulaire. |
| `selectDay` | 138 | Sélectionne une journée et ferme le formulaire. |
| `dayInfo` | 145 | Pour `MonthCalendar` : un point coloré par crise (`SEIZURE_TYPE_COLORS`), contour violet (rendez-vous à venir) ou gris (passé), et nom accessible complet (« 9 décembre : 1 crise, 1 rendez-vous »). |
| `openAddForm` | 166 | Ouvre le formulaire vide d'une nouvelle crise. |
| `startEdit` | 173 | Pré-remplit le formulaire avec la crise à modifier : type, durée répartie par `durationToFields`, déclencheurs cochés et notes. |
| `toggleTrigger` | 186 | Coche ou décoche un déclencheur. |
| `closeForm` | 190 | Ferme le formulaire et efface l'erreur. |
| `handleSave` | 195 | Convertit les champs de durée en secondes (`durationFromFields`), ajoute le fuseau (celui de la crise modifiée, sinon `currentTimeZone()`), valide la saisie avec `seizureInputSchema` (message affiché sans appel serveur), puis ajoute ou modifie la crise en base en mode personnel ou en mémoire en mode démo (`toSeizure`). Affiche `error.message` si l'action renvoie `ok: false`. |
| `handleDelete` | 256 | Ouvre la fenêtre de confirmation de suppression. |
| `confirmDelete` | 261 | Supprime la crise en base en mode personnel puis la retire de l'état local ; garde la crise et affiche `error.message` si l'action la refuse. |
| `handleExport` | 280 | Sélectionne la période, prépare les données et lance l'export PDF. |

Les callbacks `onClick`, `onChange` et les fonctions de rendu des tableaux sont des fonctions inline liées à l'interface du calendrier.

### `features/calendar/export-pdf.ts`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| [`formatDate`](../features/calendar/export-pdf.ts:13) | 13 | Convertit une clé `AAAA-MM-JJ` en date lisible selon la langue (`JJ/MM/AAAA` en français et en anglais britannique) sans décalage de fuseau. |
| [`dateKey`](../features/calendar/export-pdf.ts:18) | 18 | Convertit une date JavaScript en clé locale `AAAA-MM-JJ`. |
| [`buildSummaryLines`](../features/calendar/export-pdf.ts:30) | 30 | Lignes de résumé du PDF (total, par mois, par type, durée moyenne, déclencheurs, dernière crise), dans la langue `i18n` (français par défaut). |
| [`buildTableRows`](../features/calendar/export-pdf.ts:63) | 63 | Lignes du tableau détaillé, dans l'ordre chronologique : date, heure, type (libellé), durée, déclencheurs, notes. |
| [`exportSeizuresPdf`](../features/calendar/export-pdf.ts:84) | 84 | Construit le PDF dans la langue `i18n` reçue (titres, colonnes, avertissement, nom du fichier), ajoute le résumé et le tableau détaillé, puis déclenche son téléchargement. |

`jspdf` et `jspdf-autotable` sont chargés dynamiquement uniquement au moment de l'export.

### Données et options

| Export | Fichier | Rôle |
| --- | --- | --- |
| `fakeSeizures` | [`demo-data.ts`](../features/calendar/demo-data.ts) | Données fictives du calendrier d'accueil, construites avec `toSeizure` à l'heure de Paris (novembre et décembre 2026). |
| `fakeAppointments`, `DEMO_START` | [`demo-data.ts`](../features/calendar/demo-data.ts) | Rendez-vous fictif de la démo (15 décembre) et point de départ de la démo : décembre 2026, 9 sélectionné. |
| `SEIZURE_TYPE_COLORS` | [`colors.ts`](../features/calendar/colors.ts) | Couleur de chaque type de crise (variables CSS `--seizure-*`), toujours accompagnée d'un texte. |
| `CalendarAppointment` | [`types.ts`](../features/calendar/types.ts) | Rendez-vous affiché dans le calendrier : `date`, `time`, `type` (rien d'autre ne quitte le serveur). |
| `Seizure` | [`types.ts`](../features/calendar/types.ts) | Type partagé d'une crise : `occurredAt` (instant ISO), `timeZone`, `date` et `time` locales calculées, `type` et `triggers` (codes), `durationSeconds`, `notes`. |
| [`fakeSeizure`](../features/calendar/fixtures.ts:19) | [`fixtures.ts`](../features/calendar/fixtures.ts) | Crise fictive pour les tests, à partir d'une date et d'une heure locales. |
| `MAX_SEIZURES_PER_USER`, `SEIZURE_LIMIT_MESSAGE`, `SEIZURE_WRITE_RATE_LIMIT` | [`limits.ts`](../features/calendar/limits.ts) | Plafond de 10 000 crises par utilisateur, son message, et limite de 30 écritures par minute. |

## Statistiques

### `features/stats/StatsDashboard.tsx`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| [`StatsDashboard`](../features/stats/StatsDashboard.tsx:46) | 46 | Serveur : trois `StatCard` (total, durée moyenne, jours depuis la dernière crise), colonnes par mois et répartitions par type et déclencheur dans des `Panel` (ids `stats-par-mois`, `stats-par-type`, `stats-par-declencheur`) ; `EmptyState` sans crise. |
| `BarList` | 11 | Barres horizontales, valeur et pourcentage écrits en texte. |

### `features/stats/stats.ts`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| `countLabels` | 6 | Compte des libellés et les trie du plus fréquent au moins fréquent. |
| [`countByType`](../features/stats/stats.ts:13) | 13 | Crises par type, avec les libellés `labels` reçus (français par défaut). |
| [`countByTrigger`](../features/stats/stats.ts:19) | 19 | Crises par déclencheur : une crise compte pour chacun de ses déclencheurs, `labels.noTrigger` (« Aucun identifié ») si elle n'en a pas. |
| [`monthlyCounts`](../features/stats/stats.ts:32) | 32 | Crises par mois du premier au dernier mois concernés, mois vides inclus. Utilisé aussi par l'export PDF. |
| [`computeStats`](../features/stats/stats.ts:77) | 77 | Total, répartitions par type et déclencheur (libellés `labels`), six derniers mois, durée moyenne (sur `durationSeconds` connus) et jours depuis la dernière crise passée (tri par instant réel). |

## Statistiques globales anonymisées

Documentation complète : [`community-stats.md`](./community-stats.md).

### `features/community-stats/options.ts`

| Fonction / constante | Ligne | Rôle |
| --- | ---: | --- |
| [`MIN_USERS`](../features/community-stats/options.ts:7) | 7 | Seuil d'affichage : 10 utilisateurs distincts. |
| [`SNAPSHOT_RETENTION_DAYS`](../features/community-stats/options.ts:10) | 10 | Conservation des instantanés : 30 jours. |
| [`AGE_BRACKETS`](../features/community-stats/options.ts:15) | 15 | Les sept tranches d'âge, plus le code `UNKNOWN` (« Âge non renseigné »). |
| [`ageBracketLabel`](../features/community-stats/options.ts:31) | 31 | Libellé français d'une tranche (enregistré dans l'instantané). L'affichage utilise `t.communityStats.ageBrackets`. |
| [`ageBracketAt`](../features/community-stats/options.ts:41) | 41 | Tranche d'âge au moment d'une crise à partir de l'année de naissance (à un an près) ; `UNKNOWN` sans année ou avant la naissance. |
| [`PERIODS`](../features/community-stats/options.ts:48) | 48 | Périodes filtrables : `all`, `12m`, `30d`. |

### `features/community-stats/medication-catalog.ts`

| Fonction / constante | Ligne | Rôle |
| --- | ---: | --- |
| [`MEDICATION_CATEGORIES`](../features/community-stats/medication-catalog.ts:11) | 11 | Familles de traitement (présentation simplifiée par mécanisme principal). |
| [`MEDICATION_CATALOG`](../features/community-stats/medication-catalog.ts:31) | 31 | Substances actives reconnues, avec leurs alias (DCI et noms commerciaux) normalisés. |
| [`normalizeMedicationText`](../features/community-stats/medication-catalog.ts:74) | 74 | Minuscules, sans accent, sans chiffre, unité ni ponctuation. |
| [`normalizeMedication`](../features/community-stats/medication-catalog.ts:94) | 94 | Substance et famille d'un nom saisi (alias reconnu comme mot entier, le plus long d'abord), sinon « Autre traitement (non reconnu) » sans recopier le texte. |

### `features/community-stats/anonymize.ts`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| [`splitCells`](../features/community-stats/anonymize.ts:41) | 41 | Masquage primaire (moins de `MIN_USERS` personnes) puis secondaire (la plus petite catégorie visible est masquée tant que les masquées réunies restent sous le seuil) ; indique si le regroupement est publiable. |
| [`protectDistribution`](../features/community-stats/anonymize.ts:58) | 58 | Répartition publiable : catégories visibles triées et total distinct des catégories masquées (`grouped`), ou `null`. |
| [`protectSeries`](../features/community-stats/anonymize.ts:70) | 70 | Même règle pour une série temporelle : valeur masquée = `null`, ordre conservé. |

### `features/community-stats/compute.ts`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| `cellsBy` | 84 | Une cellule par code : crises (ou éléments) et utilisateurs distincts. |
| `typeDistribution` / `triggerDistribution` / `ageDistribution` | 105-125 | Répartitions protégées par type, par facteur (« Aucun identifié » pour une crise sans facteur) et par tranche d'âge. |
| `byQuarter` | 129 | Répartition par trimestre, `null` pour un trimestre de moins de 10 personnes. |
| [`viewKey`](../features/community-stats/compute.ts:141) | 141 | Clé `période\|âge\|type` d'une vue. |
| [`allowedFilters`](../features/community-stats/compute.ts:149) | 149 | Vues publiées : chaque période avec au plus un filtre parmi l'âge et le type. |
| `parents` | 160 | Vues parentes (une dimension remise à « tout ») pour le contrôle du complément. |
| `treatmentStats` | 168 | Participants avec ou sans traitement en cours, par médicament et par famille, comptés en personnes. |
| [`computeCommunityStats`](../features/community-stats/compute.ts:226) | 226 | Instantané complet : compteurs d'utilisateurs, puis (à partir de 10 participants) chaque vue autorisée si son effectif et son complément le permettent, avec évolutions mensuelles et trimestrielles pour « depuis le début », et traitements. Ignore les crises futures. |

### `features/community-stats/repository.ts`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| [`getStatsConsent`](../features/community-stats/repository.ts:19) | 19 | Choix de l'utilisateur, `null` sans réponse. |
| [`saveStatsConsent`](../features/community-stats/repository.ts:24) | 24 | `upsert` du choix ; un refus efface l'année de naissance. |
| [`loadCommunityStatsInput`](../features/community-stats/repository.ts:36) | 36 | Nombre d'inscrits et données des seuls consentants (crises converties, noms des traitements en cours, année de naissance), sans identifiant, nom, email ni note. |
| [`saveSnapshot`](../features/community-stats/repository.ts:85) | 85 | Transaction : `upsert` de l'instantané du jour (`day` unique) et suppression des instantanés de plus de 30 jours. |
| [`getLatestSnapshot`](../features/community-stats/repository.ts:102) | 102 | Dernier instantané (version 1), `null` s'il n'y en a pas. |

### Actualisation, consentement et filtres

| Fonction | Ligne | Fichier | Rôle |
| --- | ---: | --- | --- |
| [`refreshCommunityStats`](../features/community-stats/refresh.ts:18) | 18 | `refresh.ts` | Lit, calcule et enregistre l'instantané ; dépendances injectées pour les tests. |
| [`isAuthorizedRefresh`](../features/community-stats/refresh.ts:31) | 31 | `refresh.ts` | Compare en temps constant l'en-tête à `Bearer <CRON_SECRET>` ; refuse tout sans secret d'au moins 32 caractères. |
| [`saveMyStatsConsent`](../features/community-stats/actions.ts:19) | 19 | `actions.ts` | Server Action : session, `STATS_CONSENT_RATE_LIMIT`, `statsConsentSchema`, puis `saveStatsConsent` pour l'utilisateur de la session. |
| [`statsConsentSchema`](../features/community-stats/schemas.ts:7) | 7 | `schemas.ts` | Objet strict `{ consented, birthYear }`, année entre 1900 et l'année en cours. |
| [`parseFilters`](../features/community-stats/filters.ts:14) | 14 | `filters.ts` | Filtres de l'URL ; valeurs inconnues ramenées à « tout », croisement âge × type refusé (`conflict`). |

### Composants

| Fonction | Ligne | Fichier | Rôle |
| --- | ---: | --- | --- |
| [`ConsentForm`](../features/community-stats/ConsentForm.tsx:19) | 19 | `ConsentForm.tsx` | Client : choix Oui/Non sans présélection (`Choice`) et année facultative ; `handleSubmit` (33) valide, appelle `saveMyStatsConsent` et rafraîchit la page. |
| [`ConsentInfo`](../features/community-stats/ConsentInfo.tsx:6) | 6 | `ConsentInfo.tsx` | Serveur (`getI18n`) : ce qui est partagé, seuil de 10 personnes, retrait, lien vers la page publique. |
| [`ConsentPrompt`](../features/community-stats/ConsentPrompt.tsx:11) | 11 | `ConsentPrompt.tsx` | Serveur : invitation (`Panel` violet, id `consentement-statistiques`) affichée seulement si `getStatsConsent` renvoie `null`. |
| [`CommunityStatsDashboard`](../features/community-stats/CommunityStatsDashboard.tsx:108) | 108 | `CommunityStatsDashboard.tsx` | Serveur : date d'actualisation, indicateurs (`StatCard`), filtres (`FilterForm` (59) : formulaire `GET` en carte avec `Select`, « Appliquer » et « Réinitialiser » ; options sans effectif suffisant désactivées), sections `Panel` (`Card` (51)), graphiques, traitements et méthode, dans la langue `i18n` reçue de la page (français par défaut). `codeLabels` et `localize` remplacent les libellés français de l'instantané par ceux de la langue, à partir des codes ; les noms de substances restent ceux du catalogue. |
| [`DonutChart`](../features/community-stats/charts.tsx:54) | 54 | `charts.tsx` | Anneau SVG avec infobulles et légende chiffrée ; couleur fixée par catégorie. |
| [`BarChart`](../features/community-stats/charts.tsx:121) | 121 | `charts.tsx` | Barres horizontales avec valeur et pourcentage écrits. |
| [`MonthlyChart`](../features/community-stats/charts.tsx:160) | 160 | `charts.tsx` | Colonnes mensuelles ; mois masqué indiqué par « — » et un texte pour lecteur d'écran. |
| [`QuarterTable`](../features/community-stats/charts.tsx:216) | 216 | `charts.tsx` | Tableau des parts par trimestre. |
| [`monthlyNote`](../features/community-stats/charts.tsx:200) | 200 | `charts.tsx` | Note « — : valeur masquée » sous le graphique mensuel (remplace la constante `MONTHLY_NOTE`). |

Les graphiques, `NoData`, `formatNumber`, `percent` et `monthLabel` reçoivent une option `i18n` (français par défaut) : nombres, pourcentages, mois et trimestres sont écrits selon la langue.

### Outils de développement

| Fonction | Ligne | Fichier | Rôle |
| --- | ---: | --- | --- |
| [`seededRandom`](../features/community-stats/dev-seed-data.ts:13) | 13 | `dev-seed-data.ts` | Générateur pseudo-aléatoire à graine (mulberry32) : données fictives reproductibles. |
| [`buildFakeUsers`](../features/community-stats/dev-seed-data.ts:68) | 68 | `dev-seed-data.ts` | 40 utilisateurs fictifs (`dev-stats-NN`, `@dev-stats.invalid`) : consentements variés, crises passées, traitements, trois tranches d'âge. |
| [`devSeedCommunityUsers`](../features/community-stats/dev-tools.ts:31) | 31 | `dev-tools.ts` | Server Action de dev : remplace les comptes fictifs en une transaction (utilisateurs, consentements, crises, traitements). |
| [`devRemoveCommunityUsers`](../features/community-stats/dev-tools.ts:84) | 84 | `dev-tools.ts` | Server Action de dev : supprime les seuls comptes fictifs (préfixe et domaine), données en cascade. |
| [`devRefreshCommunityStats`](../features/community-stats/dev-tools.ts:93) | 93 | `dev-tools.ts` | Server Action de dev : `refreshCommunityStats` immédiat, sans attendre la tâche planifiée. |
| [`DevStatsTools`](../features/community-stats/DevStatsTools.tsx:14) | 14 | `DevStatsTools.tsx` | Client : les trois boutons, message de confirmation ou d'erreur, rafraîchissement de la page. |

Les trois actions refusent tout si `isDevLoginEnabled()` est faux (production ou `ENABLE_DEV_LOGIN` différent de `true`).

### Environnement de développement local (issue #115)

| Fichier / fonction | Ligne | Rôle |
| --- | ---: | --- |
| [`buildDevSeedData`](../prisma/scripts/dev-seed-data.ts:71) | 71 | Fonction pure : crises fictives sur les 180 derniers jours (environ une tous les huit jours, jamais dans le futur), trois rendez-vous (un passé, deux à venir) et deux traitements avec sept jours de prises dont un oubli. Dates calculées à partir du jour donné, générateur à graine (`seededRandom`). |
| [`prisma/scripts/seed-dev.ts`](../prisma/scripts/seed-dev.ts) | 17 | `npm run db:seed` : refuse une `DATABASE_URL` non locale, appelle `ensureDevUser` puis remplace en une transaction les crises, rendez-vous et traitements du compte de développement. |
| [`prisma/scripts/setup-dev.ts`](../prisma/scripts/setup-dev.ts) | 35 | `npm run db:setup` : refuse une base non locale, lance `prisma migrate deploy` sur la base de développement puis sur la base de test locale (`DATABASE_URL_TEST`), puis `npm run db:seed`. `run` (ligne 24) lance chaque commande `npx` ou `npm` et s'arrête au premier échec. |

### Scripts de migration des crises

| Script | Rôle |
| --- | --- |
| [`prisma/scripts/verifier-crises.mjs`](../prisma/scripts/verifier-crises.mjs) | `npm run prisma:verifier-crises` : sur la base `VERIFY_DATABASE_URL`, compare les valeurs structurées de chaque crise qui a encore ses anciennes colonnes à `convertLegacySeizure` et `parseDurationSeconds`, affiche les types avant/après, les cas non convertis tels quels et les lignes divergentes (identifiants seulement) ; `--corriger` écrit la valeur de l'application sur ces lignes. |
| [`prisma/scripts/retour-arriere-crises.sql`](../prisma/scripts/retour-arriere-crises.sql) | Remplit les anciennes colonnes des crises créées ou modifiées par la nouvelle application, pour redéployer l'ancien code. |

## Rendez-vous médicaux

### `features/appointments/actions.ts`

| Fonction | Ligne | Exécution | Rôle |
| --- | ---: | --- | --- |
| `sessionUserId` | 22 | Serveur | Renvoie l'identifiant de l'utilisateur de la session serveur, ou `null`. |
| [`addAppointment`](../features/appointments/actions.ts:27) | 27 | Serveur | `unauthenticated` sans session, `rate_limited` au-delà de 30 appels/min, puis `createAppointment`. Renvoie `ActionResult<Appointment>`. |
| [`updateAppointment`](../features/appointments/actions.ts:39) | 39 | Serveur | Même contrôle (compteur distinct), puis `editAppointment`. |
| [`deleteAppointment`](../features/appointments/actions.ts:53) | 53 | Serveur | Même contrôle (compteur distinct), puis `removeAppointment`. Renvoie `ActionResult` (`data: null`). |

Toute erreur inattendue devient `internal` via `runAction`, journalisée sans le contenu du rendez-vous.

### Logique métier, données et utilitaires

| Export | Fichier | Rôle |
| --- | --- | --- |
| [`createAppointment`](../features/appointments/service.ts:27) | [`service.ts`](../features/appointments/service.ts) | Valide avec `appointmentInputSchema` (`invalid_input`), refuse au-delà de `MAX_APPOINTMENTS_PER_USER` (`limit_reached`), puis crée via le dépôt. |
| [`editAppointment`](../features/appointments/service.ts:42) | [`service.ts`](../features/appointments/service.ts) | Valide l'`id` et l'entrée, puis modifie le rendez-vous de l'utilisateur ; `not_found` sinon. |
| [`removeAppointment`](../features/appointments/service.ts:58) | [`service.ts`](../features/appointments/service.ts) | Valide l'`id` puis supprime le rendez-vous de l'utilisateur ; `not_found` sinon. |
| `AppointmentRepository` | [`service.ts`](../features/appointments/service.ts) | Contrat d'accès aux données : `countByUser`, `create`, `updateOwned`, `deleteOwned`. |
| [`prismaAppointmentRepository`](../features/appointments/repository.ts:26) | [`repository.ts`](../features/appointments/repository.ts) | Implémentation Prisma, chaque requête filtrée par `id` et `userId` ; `P2025` converti en `null`. |
| [`listAppointments`](../features/appointments/repository.ts:55) | [`repository.ts`](../features/appointments/repository.ts) | Rendez-vous d'un utilisateur, triés par date et heure, sans `userId` (`APPOINTMENT_SELECT`). |
| [`listAppointmentsFrom`](../features/appointments/repository.ts:64) | [`repository.ts`](../features/appointments/repository.ts) | Premiers rendez-vous d'un utilisateur à partir d'une date, pour l'encadré du calendrier. |
| [`appointmentInputSchema`](../features/appointments/schemas.ts:36) | [`schemas.ts`](../features/appointments/schemas.ts) | Schéma Zod partagé : date réelle (1900 à 5 ans dans le futur, `isWithinYearsAhead` ligne 23), heure, type, rappel, textes `trim` et limités (`APPOINTMENT_TEXT_LIMITS`), champs inconnus retirés. |
| `appointmentIdSchema` | [`schemas.ts`](../features/appointments/schemas.ts) | Identifiant de rendez-vous (1 à 64 caractères). |
| `APPOINTMENT_TYPE_OPTIONS`, [`appointmentTypeOption`](../features/appointments/options.ts:27), [`appointmentTypeLabel`](../features/appointments/options.ts:54), `REMINDER_OPTIONS`, `REMINDER_LABELS`, [`reminderLabel`](../features/appointments/options.ts:48) | [`options.ts`](../features/appointments/options.ts) | Types de rendez-vous (icône, couleur, consultation ou non) et délais de rappel. Le type reste enregistré en français ; `appointmentTypeLabel` et `reminderLabel` l'affichent avec les libellés de la langue reçus. |
| `MAX_APPOINTMENTS_PER_USER`, `APPOINTMENT_LIMIT_MESSAGE`, `APPOINTMENT_WRITE_RATE_LIMIT` | [`limits.ts`](../features/appointments/limits.ts) | Plafond de 2 000 rendez-vous et limite de 30 écritures par minute. |
| [`localNow`](../features/appointments/time.ts:9), [`isUpcoming`](../features/appointments/time.ts:29), `sortKey`, `formatDate` | [`time.ts`](../features/appointments/time.ts) | Date et heure dans le fuseau `APP_TIME_ZONE` (`Europe/Paris`), séparation à venir / passé, tri et affichage. |
| [`buildConsultationRecap`](../features/appointments/recap.ts:79) | [`recap.ts`](../features/appointments/recap.ts) | Récapitulatif texte, dans la langue `i18n` reçue, des crises depuis la dernière consultation (`previousConsultation`, ligne 31) ou les 3 derniers mois (`monthsBefore`, ligne 21) : nombre, dernières crises, types (libellés), évolution mensuelle, déclencheurs (une crise compte pour chacun, `countLabels` ligne 47), questions. |
| `Appointment`, `RecapSeizure`, `LocalNow` | [`types.ts`](../features/appointments/types.ts) | Types échangés entre serveur et navigateur. |

### Composants

| Composant | Ligne | Exécution | Rôle |
| --- | ---: | --- | --- |
| [`AppointmentCalendar`](../features/appointments/AppointmentCalendar.tsx:61) | 61 | Client | Grille `MonthCalendar` (jours nommés avec le nombre de rendez-vous ; contour violet à venir, gris passé), panneaux `Panel` « À venir » (`rdv-a-venir`) et « Historique » (`rdv-historique`), fenêtres `Dialog` d'ajout/modification et de récapitulatif, `ConfirmDialog` de suppression. Handlers : `changeMonth` (84), `handleSubmit` (91, appelle `addAppointment` ou `updateAppointment`), `confirmDelete` (108), `openRecap` (125), `copyRecap` (133), `renderCard` (143), `dayInfo` (207). Helpers `emptyInput` (37) et `toInput` (53). |
| [`AppointmentForm`](../features/appointments/AppointmentForm.tsx:25) | 25 | Client | Formulaire (`Field`, `Input`, `Select`, `Textarea` ; aide du rappel reliée par `aria-describedby`) ; `handleSubmit` (44) valide avec `appointmentInputSchema` puis transmet l'entrée au parent et affiche son message d'erreur. Le champ « Observations » n'apparaît qu'en modification. |
| [`UpcomingAppointments`](../features/appointments/UpcomingAppointments.tsx:12) | 12 | Serveur | `Panel` « Prochains rendez-vous » (id `prochains-rdv`), `EmptyState` sans rendez-vous, lien vers `/rendez-vous`. |

## Traitements médicamenteux

### `features/medications/actions.ts`

| Fonction | Ligne | Exécution | Rôle |
| --- | ---: | --- | --- |
| `withUser` | 30 | Serveur | Lit l'utilisateur de la session (`unauthenticated` sinon), applique la limite de débit de l'action (`rate_limited`), puis exécute le corps dans `runAction`. |
| [`addMedication`](../features/medications/actions.ts:44) | 44 | Serveur | 30 appels/min, puis `createMedication`. Renvoie `ActionResult<Medication>`. |
| [`updateMedication`](../features/medications/actions.ts:48) | 48 | Serveur | 30 appels/min (compteur distinct), puis `editMedication`. |
| [`setMedicationArchived`](../features/medications/actions.ts:55) | 55 | Serveur | Archive (`true`) ou réactive (`false`) ; 30 appels/min, puis `changeMedicationArchive`. |
| [`deleteMedication`](../features/medications/actions.ts:61) | 61 | Serveur | 30 appels/min, puis `removeMedication` (prises supprimées en cascade). Renvoie `ActionResult` (`data: null`). |
| [`recordIntake`](../features/medications/actions.ts:65) | 65 | Serveur | 60 appels/min, puis `recordMedicationIntake` avec `localNow()` calculé par le serveur. Renvoie `ActionResult<MedicationIntake>`. |
| [`cancelIntake`](../features/medications/actions.ts:72) | 72 | Serveur | 60 appels/min, puis `cancelMedicationIntake`. |

Toute erreur inattendue devient `internal` via `runAction`, journalisée sans le contenu du traitement.

### Logique métier, calculs et données

| Export | Fichier | Rôle |
| --- | --- | --- |
| [`createMedication`](../features/medications/service.ts:48) | [`service.ts`](../features/medications/service.ts) | Valide avec `medicationInputSchema` (`invalid_input`), refuse au-delà de `MAX_MEDICATIONS_PER_USER` (`limit_reached`), puis crée via le dépôt. |
| [`editMedication`](../features/medications/service.ts:63) | [`service.ts`](../features/medications/service.ts) | Valide l'`id` et l'entrée, puis modifie le traitement de l'utilisateur ; `not_found` sinon. Les prises déjà enregistrées ne changent pas. |
| [`changeMedicationArchive`](../features/medications/service.ts:80) | [`service.ts`](../features/medications/service.ts) | Valide l'`id` et le booléen, puis archive ou réactive le traitement de l'utilisateur ; `not_found` sinon. |
| [`removeMedication`](../features/medications/service.ts:94) | [`service.ts`](../features/medications/service.ts) | Valide l'`id` puis supprime le traitement de l'utilisateur ; `not_found` sinon. |
| [`recordMedicationIntake`](../features/medications/service.ts:116) | [`service.ts`](../features/medications/service.ts) | Vérifie que le traitement appartient à l'utilisateur et n'est pas archivé ; prise prévue à cette date et cet horaire, ni future ni de plus de 7 jours ; « si besoin » : prise effectuée datée de `now` ; plafond `MAX_INTAKES_PER_USER` ; puis `upsertIntake` (pas de doublon). |
| [`cancelMedicationIntake`](../features/medications/service.ts:158) | [`service.ts`](../features/medications/service.ts) | Supprime la prise de l'utilisateur ; `not_found` sinon. |
| `MedicationRepository`, `IntakeData` | [`service.ts`](../features/medications/service.ts) | Contrat d'accès aux données : `countMedications`, `createMedication`, `findMedicationOwned`, `updateMedicationOwned`, `setArchivedOwned`, `deleteMedicationOwned`, `countIntakes`, `upsertIntake`, `deleteIntakeOwned`. |
| [`prismaMedicationRepository`](../features/medications/repository.ts:59) | [`repository.ts`](../features/medications/repository.ts) | Implémentation Prisma, chaque requête filtrée par `id` et `userId` ; `P2025` converti en `null` (`updateOrNull`, ligne 50) ; `toMedication` (37) remplace `archivedAt` par `archived`, `toIntake` (41) convertit `recordedAt` en ISO. |
| [`listMedications`](../features/medications/repository.ts:116), [`listIntakesFrom`](../features/medications/repository.ts:126), [`listAllIntakes`](../features/medications/repository.ts:136) | [`repository.ts`](../features/medications/repository.ts) | Traitements d'un utilisateur (ordre alphabétique), ses prises à partir d'une date ou toutes ses prises (export), sans `userId`. |
| [`dosesOn`](../features/medications/schedule.ts:81), [`isScheduledOn`](../features/medications/schedule.ts:66), [`isWithinPeriod`](../features/medications/schedule.ts:60) | [`schedule.ts`](../features/medications/schedule.ts) | Prises prévues d'un traitement un jour donné selon sa fréquence et sa période ; aucune pour un traitement archivé ou « si besoin ». |
| [`nextDoses`](../features/medications/schedule.ts:87) | [`schedule.ts`](../features/medications/schedule.ts) | Prochaines prises strictement après `now` (3 par défaut, 400 jours examinés au plus). |
| [`dueReminders`](../features/medications/schedule.ts:129), [`reminderTime`](../features/medications/schedule.ts:115), [`doseKey`](../features/medications/schedule.ts:106), [`intakeKey`](../features/medications/schedule.ts:110) | [`schedule.ts`](../features/medications/schedule.ts) | Rappels dus à `now` : prises du jour atteintes (avance comprise) et non renseignées, au plus un par clé `traitement\|date\|horaire`, sans rien modifier. |
| [`addDays`](../features/medications/schedule.ts:32), [`daysBetween`](../features/medications/schedule.ts:37), [`isoWeekday`](../features/medications/schedule.ts:42), [`toMinutes`](../features/medications/schedule.ts:48), [`fromMinutes`](../features/medications/schedule.ts:54) | [`schedule.ts`](../features/medications/schedule.ts) | Arithmétique sur les clés `AAAA-MM-JJ` en UTC (indépendante des changements d'heure) et sur les horaires `HH:MM`. |
| [`medicationInputSchema`](../features/medications/schemas.ts:34), [`normalizeDose`](../features/medications/schemas.ts:23), [`intakeInputSchema`](../features/medications/schemas.ts:114), [`recordIdSchema`](../features/medications/schemas.ts:107) | [`schemas.ts`](../features/medications/schemas.ts) | Validation partagée : dose positive normalisée, unité, fréquence, jours, 1 à 6 horaires distincts, dates, consignes, rappels ; statut de prise `taken` ou `missed`. |
| [`doseUnitLabel`](../features/medications/format.ts:14), [`formatDose`](../features/medications/format.ts:20), [`describeSchedule`](../features/medications/format.ts:29), [`describePeriod`](../features/medications/format.ts:44), [`formatRecordedAt`](../features/medications/format.ts:56) | [`format.ts`](../features/medications/format.ts) | Textes d'affichage dans la langue `i18n` reçue (français par défaut) : séparateur décimal, unité traduite, jours et dates par `Intl`. L'instant d'enregistrement est formaté dans `APP_TIME_ZONE`. |
| `FREQUENCY_OPTIONS`, `FREQUENCY_LABELS`, [`frequencyLabel`](../features/medications/options.ts:20), `DOSE_UNITS`, `DOSE_UNIT_LABELS`, `WEEKDAY_OPTIONS`, `REMINDER_OFFSET_OPTIONS`, `REMINDER_OFFSET_LABELS`, [`reminderOffsetLabel`](../features/medications/options.ts:74), `INTAKE_STATUS_LABELS` | [`options.ts`](../features/medications/options.ts) | Listes fermées du formulaire et libellés français ; les fonctions de libellé acceptent les libellés d'une autre langue. |
| `MAX_MEDICATIONS_PER_USER`, `MAX_INTAKES_PER_USER`, `INTAKE_RECORD_WINDOW_DAYS`, `INTAKE_HISTORY_DAYS`, `MEDICATION_WRITE_RATE_LIMIT`, `INTAKE_WRITE_RATE_LIMIT` | [`limits.ts`](../features/medications/limits.ts) | 200 traitements, 100 000 prises, 7 jours de saisie, 30 jours d'historique, 30 et 60 écritures par minute. |
| `Medication`, `MedicationIntake`, `IntakeStatus`, `ScheduledDose` | [`types.ts`](../features/medications/types.ts) | Types échangés entre serveur et navigateur. |

### Composants

| Composant | Ligne | Exécution | Rôle |
| --- | ---: | --- | --- |
| [`MedicationTracker`](../features/medications/MedicationTracker.tsx:89) | 89 | Client | Rappels (encadré d'avertissement, région « Rappels »), panneaux `Panel` des prises du jour (dont « si besoin »), de l'historique groupé par jour, des traitements actifs et archivés, fenêtre `Dialog` d'ajout/modification et `ConfirmDialog` de suppression. Un minuteur met à jour l'heure chaque minute. Handlers : `replaceMedication` (127), `run` (132, bloque les boutons et affiche le refus), `record` (146, appelle `recordIntake`), `cancel` (157, `cancelIntake`), `toggleArchive` (166, `setMedicationArchived`), `handleSubmit` (175, `addMedication` ou `updateMedication`), `confirmDelete` (190, `deleteMedication`), `renderDose` (208), `renderMedication` (251). Helpers `emptyInput` (45), `toInput` (62) et `StatusLabel` (79, icône et libellé). |
| [`MedicationForm`](../features/medications/MedicationForm.tsx:38) | 38 | Client | Formulaire labellisé (styles `controlClasses`, `labelClasses`, `hintClasses` ; les aides restent dans le libellé) ; `set` (48), `setTime` (52), `toggleDay` (56) ; `handleSubmit` (60) valide avec `medicationInputSchema` puis transmet l'entrée au parent et affiche son message d'erreur. Jours de la semaine, horaires et rappels n'apparaissent que si la fréquence les utilise. |

## Fiche d'urgence

### `features/emergency/actions.ts`

| Fonction | Ligne | Exécution | Rôle |
| --- | ---: | --- | --- |
| [`saveEmergencyCard`](../features/emergency/actions.ts:15) | 15 | Serveur | `unauthenticated` sans session, `rate_limited` au-delà de 10 appels/min, puis `saveCard`. Renvoie `ActionResult` (`data: null`) ; toute erreur inattendue devient `internal`. |

| Export | Fichier | Rôle |
| --- | --- | --- |
| [`saveCard`](../features/emergency/service.ts:13) | [`service.ts`](../features/emergency/service.ts) | Logique métier sans base : valide avec `emergencyCardSchema` (`invalid_input`) puis enregistre via le dépôt. |
| `EmergencyCardRepository` | [`service.ts`](../features/emergency/service.ts) | Contrat d'accès aux données : `save(userId, data)`. |
| [`prismaEmergencyCardRepository`](../features/emergency/repository.ts:5) | [`repository.ts`](../features/emergency/repository.ts) | Implémentation Prisma : `upsert` sur le `userId` de la session. |
| [`emergencyCardSchema`](../features/emergency/schemas.ts:25) | [`schemas.ts`](../features/emergency/schemas.ts) | Schéma Zod partagé par le formulaire et le serveur : `trim`, longueur maximale par champ, nom obligatoire, format des téléphones, champs inconnus retirés. Construit avec `text` (9) et `phone` (17). |
| `EMERGENCY_CARD_RATE_LIMIT` | [`limits.ts`](../features/emergency/limits.ts) | 10 enregistrements par minute et par utilisateur. |
| [`EmergencyGuide`](../features/emergency/EmergencyGuide.tsx:21) | `EmergencyGuide.tsx` | Serveur : « Témoin d'une crise ? Les bons gestes » — texte avec le 15 et le 112 en gras (`rich`), boutons d'appel `tel:` sur téléphone, quatre étapes numérotées, lien vers `/urgence` si `showFullLink`. Constantes exportées `SAMU` et `EUROPEAN_EMERGENCY`, réutilisées par `/contact`. |
| [`LoginPrompt`](../features/emergency/LoginPrompt.tsx:8) | `LoginPrompt.tsx` | Serveur : carte d'invitation des visiteurs (connexion, inscription), masquée à l'impression. |
| [`PrintButton`](../features/emergency/PrintButton.tsx:7) | `PrintButton.tsx` | Client : bouton avec icône d'imprimante qui appelle `window.print()`. |
| [`EmergencyCardForm`](../features/emergency/EmergencyCardForm.tsx:31) | `EmergencyCardForm.tsx` | Carte en deux colonnes (`Field`, `Input`, `Textarea`) ; `handleSubmit` (37) valide avec `emergencyCardSchema`, appelle `saveEmergencyCard`, affiche `error.message` en cas de refus, sinon revient à `/urgence`. |

## Information

### Composants

| Fonction | Ligne | Fichier | Rôle |
| --- | ---: | --- | --- |
| [`ResourceCard`](../features/information/ResourceCard.tsx:21) | 21 | `ResourceCard.tsx` | Serveur (`getI18n`) : carte commune d'un site externe — catégorie facultative (`Badge`), nom, description en français (`lang="fr"`), lien officiel (nouvel onglet annoncé, icône collée au dernier mot) et date de vérification dans la langue de la page. |
| [`AssociationCard`](../features/information/AssociationCard.tsx:6) | 6 | `AssociationCard.tsx` | Serveur : `ResourceCard` d'une association (« Visiter le site de … »). |
| [`DirectoryCard`](../features/information/DirectoryCard.tsx:6) | 6 | `DirectoryCard.tsx` | Serveur : `ResourceCard` d'un annuaire ou d'un centre, avec son type en pastille (`t.information.directory.kinds`). |
| [`CountrySections`](../features/information/CountrySections.tsx:14) | 14 | `CountrySections.tsx` | Serveur, générique (`T extends { id, country }`) : liens d'accès rapide par pays, puis une section par pays présent (`id` = code, titre `titre-{id}`) avec les fiches rendues par `renderItem`. |
| [`TreatmentCard`](../features/information/TreatmentCard.tsx:11) | 11 | `TreatmentCard.tsx` | Serveur : fiche d'un traitement (contenu en français), sources en liens externes, date de vérification et état de la relecture médicale. |

| [`RegionMap`](../features/information/neurologists/RegionMap.tsx:16) | 16 | `neurologists/RegionMap.tsx` | Serveur : carte SVG intégrée (`REGION_PATHS`, encarts `INSETS`) dans un `<nav>` ; chaque région est un lien SVG vers `regionHref(slug)` avec nom accessible « Région, N neurologues » et `<title>` ; la région active est dessinée en dernier, contour épais et `aria-current="page"`. |
| [`RegionList`](../features/information/neurologists/RegionList.tsx:15) | 15 | `neurologists/RegionList.tsx` | Serveur : alternative textuelle à la carte, régions métropolitaines puis d'outre-mer triées par nom traduit, avec leur nombre de neurologues ; région active cochée, en gras, `aria-current`. |
| [`NeurologistFiltersForm`](../features/information/neurologists/NeurologistFiltersForm.tsx:15) | 15 | `neurologists/NeurologistFiltersForm.tsx` | Serveur : formulaire GET vers `/annuaire/neurologues#resultats` (région en champ caché, département « Nom (code) » si la région en a plusieurs, ville ou code postal, tri `nom`/`ville`) et lien pour effacer les filtres. |
| [`NeurologistList`](../features/information/neurologists/NeurologistList.tsx:36) | 36 | `neurologists/NeurologistList.tsx` | Serveur : un `<article>` par neurologue (« Dr Prénom NOM »), ses lieux d'exercice dans `Site` (10) : `<address>` avec raison sociale, adresse, code postal et commune, téléphone en lien `tel:` formaté par `formatPhone`. |
| [`ResultsPagination`](../features/information/neurologists/ResultsPagination.tsx:10) | 10 | `neurologists/ResultsPagination.tsx` | Serveur : `<nav>` « Pages des résultats » avec « Page précédente », « Page N sur M » et « Page suivante » (liens `filtersHref` qui gardent les filtres) ; rien quand tout tient sur une page. |

### `features/information/neurologists/search.ts`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| [`parseFilters`](../features/information/neurologists/search.ts:18) | 18 | Lit `region`, `departement`, `ville`, `tri` et `page` dans l'URL : région connue sinon `null` (avec `unknownRegion` si une valeur était fournie), département gardé seulement s'il appartient à la région, ville limitée à 80 caractères, tri `name` par défaut, page entière positive sinon 1. |
| [`normalizeText`](../features/information/neurologists/search.ts:37) | 37 | Texte comparable : sans accents ni casse, tirets et apostrophes en espaces, « st »/« ste » lus « saint »/« sainte ». |
| [`searchNeurologists`](../features/information/neurologists/search.ts:60) | 60 | Neurologues de la région, avec leurs seuls lieux qui correspondent au département et à la ville (ou au début du code postal) ; tri par nom (ordre des données) ou par ville. Liste vide sans région. |
| [`countByRegion`](../features/information/neurologists/search.ts:79) | 79 | Nombre de neurologues par région (un praticien compte une fois par région où il exerce). |
| [`regionHref`](../features/information/neurologists/search.ts:91) | 91 | Adresse d'une région : `/annuaire/neurologues?region=…#resultats`. |
| [`filtersHref`](../features/information/neurologists/search.ts:96) | 96 | Adresse d'une page de résultats avec les filtres actuels (`region`, `departement`, `ville`, `tri=ville`, `page` si > 1) et l'ancre `#resultats`. |
| [`paginate`](../features/information/neurologists/search.ts:109) | 109 | Découpe une liste en pages de `PAGE_SIZE` (30) : éléments de la page, numéro ramené entre 1 et le nombre de pages, rangs du premier et du dernier élément. |
| [`formatPhone`](../features/information/neurologists/search.ts:118) | 118 | « 0299000000 » → « 02 99 00 00 00 ». |

### `features/information/neurologists/regions.ts`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| [`isRegionSlug`](../features/information/neurologists/regions.ts:166) | 166 | Vrai si la valeur est l'identifiant d'une des 18 régions. |
| [`getDepartment`](../features/information/neurologists/regions.ts:170) | 170 | Département par code (« 35 », « 2A », « 974 »). |
| [`departmentsOf`](../features/information/neurologists/regions.ts:174) | 174 | Départements d'une région. |
| [`departmentFromCommune`](../features/information/neurologists/regions.ts:181) | 181 | Département d'un code commune INSEE (97x pour l'outre-mer, 2A/2B pour la Corse) ; `undefined` pour les collectivités d'outre-mer, l'étranger ou un code invalide. |

### `features/information/neurologists/import.ts` et scripts

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| [`columnIndex`](../features/information/neurologists/import.ts:37) | 37 | Position de chaque colonne utilisée (`COLUMNS`) d'après la ligne d'en-tête ; erreur explicite si une colonne a disparu. |
| [`capitalizeName`](../features/information/neurologists/import.ts:50) | 50 | Met en forme un prénom (« JEAN-LOUIS » → « Jean-Louis »). |
| [`normalizePhone`](../features/information/neurologists/import.ts:57) | 57 | Numéro français à 10 chiffres, sinon `undefined`. |
| [`parseActivity`](../features/information/neurologists/import.ts:66) | 66 | Une ligne de l'extraction → activité d'un neurologue (`NEUROLOGY_SPECIALTIES`, `SM32`) avec les seuls champs affichés, ou `null` (autre spécialité, lieu absent ou hors des 18 régions). |
| [`groupActivities`](../features/information/neurologists/import.ts:115) | 115 | Regroupe les lieux par identifiant RPPS ; un même lieu (même adresse) publié plusieurs fois est fusionné par `mergeSites` (105), qui ne garde la raison sociale que si elles concordent et garde le premier téléphone connu ; trie par nom, prénom et RPPS. |
| [`main`](../features/information/neurologists/scripts/import-neurologists.ts:48) | 48 | `npm run neurologues:importer` : dernière extraction via l'API data.gouv.fr (`latestExtraction`) ou fichier local avec `--date` (`localExtraction`, 41), lecture en flux, écriture de `neurologists.json` (un neurologue par ligne). |
| [`main`](../features/information/neurologists/scripts/generate-region-paths.ts:126) | 126 | `npm run neurologues:carte` : contours france-geojson projetés (`projector`, 49), simplifiés (`simplify`, 70, Douglas-Peucker), petites îles retirées (`shape`, 112), écrits dans `region-paths.ts`. |

### `features/information/format.ts`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| [`formatDate`](../features/information/format.ts:4) | 4 | Convertit une clé `AAAA-MM-JJ` en date affichée selon la locale `Intl` reçue (`fr-FR` par défaut), sans décalage de fuseau. |

### Données

| Export | Fichier | Rôle |
| --- | --- | --- |
| `ASSOCIATIONS` | [`associations.ts`](../features/information/associations.ts) | Liste des associations par pays. |
| `DIRECTORY` | [`directory.ts`](../features/information/directory.ts) | Annuaires officiels et centres spécialisés. |
| `COUNTRIES` | [`countries.ts`](../features/information/countries.ts) | Pays affichés et leur libellé. |
| `Association`, `DirectoryEntry`, `DirectoryKind`, `Country` | [`types.ts`](../features/information/types.ts) | Types partagés de la feature. |
| `NEUROLOGIST_DATA` | [`neurologists/data.ts`](../features/information/neurologists/data.ts) | Neurologues importés (`neurologists.json`), lus côté serveur uniquement. |
| `REGIONS`, `REGION_SLUGS`, `DEPARTMENTS` | [`neurologists/regions.ts`](../features/information/neurologists/regions.ts) | 18 régions (codes INSEE, outre-mer) et 101 départements. |
| `REGION_PATHS`, `INSETS`, `MAP_WIDTH`, `MAP_HEIGHT` | [`neurologists/region-paths.ts`](../features/information/neurologists/region-paths.ts) | Tracés SVG générés des régions et encarts d'outre-mer. |
| `NEUROLOGISTS_PATH`, `RESULTS_ID`, `PAGE_SIZE` | [`neurologists/search.ts`](../features/information/neurologists/search.ts) | Adresse de la page, ancre de la liste et nombre de neurologues par page. |
| `Neurologist`, `PracticeSite`, `NeurologistDataset`, `NeurologistFilters`, `SortOrder` | [`neurologists/types.ts`](../features/information/neurologists/types.ts) | Types de la carte des neurologues. |

## Composants partagés

### `components/layout/Navbar.tsx`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| [`Navbar`](../components/layout/Navbar.tsx:37) | 37 | Barre collante dans un `<nav aria-label>` : `Logo` (compact si connecté), liens publics (`PUBLIC_LINKS`, `aria-current="page"` sur la page en cours), bouton Urgence (icône seule sous 420 px), `LanguageSwitcher` compact, `ThemeToggle`, actions de compte, `UserMenu` si connecté ; sous 1024 px, panneau mobile ouvert par ☰ (fermé par Échap, clic extérieur ou navigation). |
| `isActive` | 29 | Vrai si l'adresse courante correspond au lien (accueil exact, sinon préfixe). |
| `accountActions` | 56 | Visiteur : « Connexion » et « S'inscrire » ; connecté : « Mon calendrier » ; espace réservé pendant le chargement. `inMenu` : boutons pleine largeur du panneau mobile. |

`Navbar` est un Client Component car il utilise `authClient.useSession()` et des événements navigateur.

### `components/layout/Footer.tsx`

| Fonction | Ligne | Exécution | Rôle |
| --- | ---: | --- | --- |
| [`Footer`](../components/layout/Footer.tsx:16) | 16 | Serveur | Pied de page commun : « Données privées », lien « Projet open source » (`SOURCE_CODE_URL`, nouvel onglet annoncé), avertissement médical et liens À propos, Contact, Mentions légales, Confidentialité (`<nav aria-label>`). |

### `components/layout/Logo.tsx`

| Fonction | Ligne | Exécution | Rôle |
| --- | ---: | --- | --- |
| [`Logo`](../components/layout/Logo.tsx:11) | 11 | Serveur/Client | Pictogramme, nom et slogan (textes `t.brand` reçus en props), lien vers l'accueil nommé « Épilepsie : retour à l'accueil ». `compact` masque le slogan sous 640 px. |

### `components/layout/UserMenu.tsx`

| Fonction | Ligne | Exécution | Rôle |
| --- | ---: | --- | --- |
| [`UserMenu`](../components/layout/UserMenu.tsx:26) | 26 | Client | Avatar ouvrant le menu des pages personnelles (7 liens avec icônes) puis `SignOutButton` ; fermeture gérée par `useDismiss`. |

### `components/layout/LanguageSwitcher.tsx`

| Fonction | Ligne | Exécution | Rôle |
| --- | ---: | --- | --- |
| [`LanguageSwitcher`](../components/layout/LanguageSwitcher.tsx:43) | 43 | Client | `variant="select"` (défaut, `SelectSwitcher` (47)) : liste déroulante avec libellé (menu mobile, gestion du compte). `variant="compact"` (`CompactSwitcher` (77)) : bouton « FR » nommé « Langue : Français » ouvrant la liste des langues (`aria-current` sur la langue en cours ; `choose` (87) ignore la langue déjà active). Noms dans leur propre langue (`lang`). |
| `useLanguageChange` | 22 | Client | Hook commun : `change` (27) appelle `changeLanguage` puis recharge la page, ou garde l'erreur traduite ; expose `pending` et `failure`. |

### `components/layout/ThemeToggle.tsx`

| Fonction | Ligne | Exécution | Rôle |
| --- | ---: | --- | --- |
| [`ThemeToggle`](../components/layout/ThemeToggle.tsx:18) | 18 | Client | Bouton à bascule « Thème sombre » (`aria-pressed`) : `onClick` appelle `setTheme` de `useTheme` (changement immédiat, sans rechargement). Icône lune ou soleil choisie par CSS (`dark:`), juste dès le premier affichage. Prop `showLabel` : libellé visible (gestion du compte) au lieu de l'icône seule avec `aria-label` (barre de navigation). |

## Système de design (`components/ui/`)

Briques visuelles sans logique métier, détaillées dans [`components/README.md`](../components/README.md). Elles n'utilisent que des jetons de couleur (`bg-surface`, `text-ink-muted`…) définis dans `app/globals.css`.

| Export | Ligne | Fichier | Exécution | Rôle |
| --- | ---: | --- | --- | --- |
| [`cn`](../components/ui/cn.ts:2) | 2 | `cn.ts` | Partout | Joint des classes en ignorant les valeurs fausses. |
| [`Icon`](../components/ui/Icon.tsx:165) | 165 | `Icon.tsx` | Serveur/Client | Icône SVG décorative (`aria-hidden`), type `IconName`. |
| [`buttonClasses`](../components/ui/Button.tsx:47) | 47 | `Button.tsx` | Partout | Classes d'un bouton selon `variant`, `size`, `block`. |
| [`Button`](../components/ui/Button.tsx:73), [`ButtonLink`](../components/ui/Button.tsx:83) | 73, 83 | `Button.tsx` | Serveur/Client | Bouton (`type="button"` par défaut) et lien interne en forme de bouton, avec `icon` / `iconAfter`. |
| [`cardClasses`](../components/ui/Card.tsx:30), [`Card`](../components/ui/Card.tsx:40), [`Panel`](../components/ui/Card.tsx:64) | 30, 40, 64 | `Card.tsx` | Serveur/Client | Classes et boîte d'une carte (`tone`, `padding`, `raised`, `as`) ; section titrée `aria-labelledby` avec description et actions. |
| [`Badge`](../components/ui/Badge.tsx:25) | 25 | `Badge.tsx` | Serveur/Client | Pastille (`tone`, `icon`). |
| [`IconTile`](../components/ui/IconTile.tsx:27) | 27 | `IconTile.tsx` | Serveur/Client | Icône sur carré coloré (`tone`, `size`). |
| [`Alert`](../components/ui/Alert.tsx:29), [`FormMessage`](../components/ui/Alert.tsx:50) | 29, 50 | `Alert.tsx` | Serveur/Client | Encadré avec icône (`tone`, `role`, `title`) ; ligne d'erreur (`role="alert"`) ou de succès (`role="status"`). |
| [`Input`](../components/ui/Field.tsx:18), [`Select`](../components/ui/Field.tsx:22), [`Textarea`](../components/ui/Field.tsx:26), [`Choice`](../components/ui/Field.tsx:36), [`Field`](../components/ui/Field.tsx:57), [`Fieldset`](../components/ui/Field.tsx:84) | 18–84 | `Field.tsx` | Serveur/Client | Champs natifs stylés, case/radio avec libellé, libellé + aide (`hintId`), groupe avec légende. Constantes `controlClasses`, `labelClasses`, `hintClasses`. |
| [`Container`](../components/ui/Layout.tsx:21), [`PageHeader`](../components/ui/Layout.tsx:36), [`Page`](../components/ui/Layout.tsx:58), [`Section`](../components/ui/Layout.tsx:79), [`SectionHeading`](../components/ui/Layout.tsx:99) | 21–99 | `Layout.tsx` | Serveur/Client | Largeurs `sm`/`md`/`lg`/`xl`, en-tête h1 de page, gabarit de page annexe, bloc h2 pleine largeur, titre de section. |
| [`LinkCard`](../components/ui/LinkCard.tsx:19), [`FeatureCard`](../components/ui/LinkCard.tsx:52) | 19, 52 | `LinkCard.tsx` | Serveur/Client | Carte cliquable vers une page ; carte de fonctionnalité. |
| [`StatCard`](../components/ui/StatCard.tsx:12) | 12 | `StatCard.tsx` | Serveur/Client | Chiffre clé (libellé, valeur, précision). |
| [`EmptyState`](../components/ui/EmptyState.tsx:13) | 13 | `EmptyState.tsx` | Serveur/Client | Message d'une liste vide, action facultative. |
| [`Dialog`](../components/ui/Dialog.tsx:28) | 28 | `Dialog.tsx` | Client | Fenêtre modale `<dialog>` (titre, `eyebrow`, `footer`, `size`, `closeLabel`, focus sur `data-autofocus`). |
| [`ConfirmDialog`](../components/ui/ConfirmDialog.tsx:29) | 29 | `ConfirmDialog.tsx` | Client | Confirmation d'une suppression : « Annuler » (focus) et bouton rouge, `pending`, `error`. |
| [`MonthCalendar`](../components/ui/MonthCalendar.tsx:56), [`dayKey`](../components/ui/MonthCalendar.tsx:52) | 56, 52 | `MonthCalendar.tsx` | Client | Grille d'un mois (lundi en premier, mois voisins grisés) décrite par `getDay(key)` : points, contour, nom accessible ; `aria-pressed` et `aria-current="date"`. `dayKey` → `AAAA-MM-JJ`. |
| [`useDismiss`](../components/ui/useDismiss.ts:8) | 8 | `useDismiss.ts` | Client | Ferme un menu au clic extérieur, avec Échap (focus rendu au bouton) ou quand le focus en sort. |

## Thème clair et sombre (`lib/theme/`)

Guide complet : [`lib/theme/README.md`](../lib/theme/README.md).

### `lib/theme/config.ts`

| Fonction ou constante | Ligne | Rôle |
| --- | ---: | --- |
| [`THEMES`, `Theme`](../lib/theme/config.ts:4) | 4 | Thèmes pris en charge : `light`, `dark`. |
| [`DEFAULT_THEME`](../lib/theme/config.ts:8) | 8 | Thème clair, appliqué sans choix enregistré. |
| [`THEME_STORAGE_KEY`](../lib/theme/config.ts:12) | 12 | Clé `theme` du `localStorage`. |
| [`THEME_ATTRIBUTE`](../lib/theme/config.ts:15) | 15 | Attribut `data-theme` posé sur `<html>`. |
| [`isTheme`](../lib/theme/config.ts:17) | 17 | Vrai pour `light` ou `dark`. |
| [`resolveTheme`](../lib/theme/config.ts:22) | 22 | Valeur enregistrée, absente ou invalide → thème à appliquer (clair par défaut). |
| [`THEME_INIT_SCRIPT`](../lib/theme/config.ts:30) | 30 | Script autonome exécuté dans `<head>` avant le premier affichage : pose `data-theme` d'après le `localStorage` (thème clair si absent, invalide ou stockage refusé). |

### `lib/theme/theme.ts`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| [`THEME_CHANGE_EVENT`](../lib/theme/theme.ts:7) | 7 | Événement `theme-change` émis sur `window` à chaque changement dans l'onglet. |
| [`getDocumentTheme`](../lib/theme/theme.ts:10) | 10 | Thème affiché, lu sur `<html>`. |
| [`applyTheme`](../lib/theme/theme.ts:15) | 15 | Pose `data-theme` sans enregistrer. |
| [`readStoredTheme`](../lib/theme/theme.ts:20) | 20 | Thème enregistré, ou thème clair (rien d'enregistré, stockage refusé). |
| [`setTheme`](../lib/theme/theme.ts:29) | 29 | Applique, enregistre dans le `localStorage` et émet `theme-change`. |
| [`subscribeTheme`](../lib/theme/theme.ts:41) | 41 | Abonnement aux changements de l'onglet et des autres onglets (`storage`, qui réapplique le thème) ; renvoie la fonction de désabonnement. |

### `lib/theme/useTheme.ts`

| Fonction | Ligne | Exécution | Rôle |
| --- | ---: | --- | --- |
| [`useTheme`](../lib/theme/useTheme.ts:10) | 10 | Client | `{ theme, setTheme }` par `useSyncExternalStore` : thème clair côté serveur, valeur de `<html>` dès l'hydratation ; tous les sélecteurs restent synchronisés. |

## Langues (`lib/i18n/`)

Guide complet : [`lib/i18n/README.md`](../lib/i18n/README.md).

### `lib/i18n/config.ts`

Sans import : utilisé par le proxy, le serveur et le navigateur.

| Export / fonction | Ligne | Rôle |
| --- | ---: | --- |
| `LOCALES`, `Locale` | 6 | Langues prises en charge (`fr`, `en`) et leur type. |
| `DEFAULT_LOCALE` | 10 | `fr` : langue par défaut et langue de secours. |
| `LOCALE_COOKIE`, `LOCALE_COOKIE_MAX_AGE` | 13 | Cookie `langue` et sa durée (un an). |
| `LOCALE_SETTINGS` | 24 | Nom de chaque langue dans sa langue et locale `Intl` (`fr-FR`, `en-GB`). |
| [`isLocale`](../lib/i18n/config.ts:29) | 29 | Vrai pour un code de langue pris en charge. |
| [`matchAcceptLanguage`](../lib/i18n/config.ts:35) | 35 | En-tête `Accept-Language` → première langue prise en charge selon les poids `q`, ou `null`. |
| [`resolveLocale`](../lib/i18n/config.ts:53) | 53 | Cookie valide, sinon langue du navigateur, sinon français. |
| [`localeFromCookieHeader`](../lib/i18n/config.ts:59) | 59 | Lit le cookie `langue` dans un en-tête `Cookie` brut. |

### `lib/i18n/i18n.ts`

| Export / fonction | Ligne | Rôle |
| --- | ---: | --- |
| `DeepPartial`, `PluralForms`, `TemplateParams` | 9 | Dictionnaire partiel, formes du pluriel (`one`, `other`, `zero` facultatif), paramètres d'un texte. |
| `mergeWithFallback` | 24 | Complète un dictionnaire par le français ; une liste de paragraphes est remplacée en entier. |
| [`withFrenchFallback`](../lib/i18n/i18n.ts:42) | 42 | Dictionnaire partiel → dictionnaire complet (textes manquants en français). |
| [`getMessages`](../lib/i18n/i18n.ts:49) | 49 | Dictionnaire complet d'une langue, mis en cache. |
| [`interpolate`](../lib/i18n/i18n.ts:59) | 59 | Remplace `{nom}` par les paramètres ; un paramètre inconnu reste tel quel. |
| `I18n` | 66 | `locale`, `intlLocale`, `t`, `format`, `plural`, `number`, `list`, `error`. |
| `compileErrorPatterns` | 87 | Transforme les clés à paramètres de `errors` en expressions régulières. |
| [`createI18n`](../lib/i18n/i18n.ts:109) | 109 | Outils d'une langue, mis en cache. `error(message)` traduit un message d'erreur français (exact, puis modèle à paramètres), sinon le renvoie tel quel. |

### `lib/i18n/server.ts`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| [`getLocale`](../lib/i18n/server.ts:9) | 9 | Langue de la page en cours de rendu, lue dans le paramètre racine `[locale]` (`next/root-params`). |
| [`getI18n`](../lib/i18n/server.ts:14) | 14 | `createI18n(await getLocale())` pour les Server Components et `generateMetadata`. |
| [`getRequestLocale`](../lib/i18n/server.ts:20) | 20 | Langue d'une Server Action ou d'une route API (cookie, puis `Accept-Language`, puis français). |

### `lib/i18n/I18nProvider.tsx`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| [`I18nProvider`](../lib/i18n/I18nProvider.tsx:13) | 13 | Donne la langue de la page aux Client Components (seul le code de langue traverse la frontière serveur/client). |
| [`useI18n`](../lib/i18n/I18nProvider.tsx:17) | 17 | Outils de la langue courante ; français sans fournisseur (tests). |

### `lib/i18n/dates.ts`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| [`monthNames`](../lib/i18n/dates.ts:23) | 23 | Noms des 12 mois avec majuscule. |
| [`weekdayNamesShort`](../lib/i18n/dates.ts:30) | 30 | Jours abrégés du lundi au dimanche, sans point final. |
| [`weekdayNamesNarrow`](../lib/i18n/dates.ts:40) | 40 | Initiale de chaque jour, du lundi au dimanche (« L M M J V S D ») : en-têtes du calendrier sur téléphone. |
| [`weekdayNamesLong`](../lib/i18n/dates.ts:47) | 47 | Jours complets du lundi au dimanche. |
| [`formatDateKey`](../lib/i18n/dates.ts:53) | 53 | `"AAAA-MM-JJ"` → date affichée selon la langue, calculée en UTC (aucun décalage). |
| [`formatMonthKey`](../lib/i18n/dates.ts:63) | 63 | `"AAAA-MM"` → mois court ou long et année. |

### `lib/i18n/rich.tsx`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| [`rich`](../lib/i18n/rich.tsx:10) | 10 | Texte traduit dont chaque `{nom}` reçoit un nœud React (`<strong>`, lien) : la phrase reste entière dans le dictionnaire. Un `{nom}` sans nœud reste écrit tel quel. |

### `lib/i18n/messages/`

`fr.ts` exporte `fr` (référence) et le type `Messages` ; `en.ts` exporte `en`, typé `Messages` : le compilateur refuse une clé manquante. `errors` associe chaque message d'erreur français à sa traduction.

### `lib/prisma.ts`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| `createClient` | 11 | Crée un `PrismaClient` sur `DATABASE_URL` avec l'adaptateur choisi par `selectDatabaseDriver` : `PrismaNeon` pour Neon, `PrismaPg` (TCP standard) pour un PostgreSQL local ou autre. |

| Export | Rôle |
| --- | --- |
| `prisma` | Instance Prisma partagée, conservée sur `globalThis` en développement pour éviter les connexions multiples pendant le hot reload. |

### `lib/database-driver.ts`

Fonctions pures, sans dépendance : utilisées par `lib/prisma.ts`, `e2e/db.ts` et les scripts de `prisma/scripts/`.

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| [`isNeonDatabaseUrl`](../lib/database-driver.ts:25) | 25 | Vrai si l'hôte de l'URL se termine par `.neon.tech`. |
| [`isLocalDatabaseUrl`](../lib/database-driver.ts:32) | 32 | Vrai pour `localhost`, `127.0.0.1`, `::1` ou `host.docker.internal` : garde-fou des scripts qui écrivent des données fictives. |
| [`selectDatabaseDriver`](../lib/database-driver.ts:37) | 37 | `"neon"` ou `"pg"` selon l'URL ; `DATABASE_DRIVER=neon\|pg` force le choix, toute autre valeur lève une erreur. |

### `lib/email.ts`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| `printEmailInDevelopment` | 14 | Écrit l'email complet (destinataire, objet, texte avec le lien) dans le terminal. |
| [`sendEmail`](../lib/email.ts:29) | 29 | Envoie l'email avec Resend. Sans `RESEND_API_KEY` ou `EMAIL_FROM` : l'écrit dans le terminal si `NODE_ENV=development` (`npm run dev`), lève « La configuration email est incomplète. » sinon. |
| `redact` | 56 | Masque liens et adresses dans un message d'erreur avant journalisation. |
| [`sendEmailInBackground`](../lib/email.ts:65) | 65 | Envoi sans attendre ; un échec est journalisé sans adresse ni lien. |

### `lib/rate-limit.ts`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| [`consumeRateLimit`](../lib/rate-limit.ts:21) | 21 | Compte un appel `(userId, action)` dans la table `ActionRateLimit` (fenêtre fixe, requête SQL atomique, horloge de la base) et renvoie `true` si le nombre d'appels reste sous `max`. |

| Export | Rôle |
| --- | --- |
| `RateLimitRule` | `{ max, windowSeconds }`. |

Le message affiché quand la limite est atteinte est `ACTION_ERROR_MESSAGES.rate_limited` (voir ci-dessous).

### `lib/action-result.ts`

Aucune dépendance serveur : importable par les Client Components.

| Export | Ligne | Rôle |
| --- | ---: | --- |
| `ActionErrorCode` | 7 | `unauthenticated`, `invalid_input`, `not_found`, `rate_limited`, `limit_reached`, `internal`. |
| `ActionResult<T>` | 17 | `{ ok: true, data }` ou `{ ok: false, error: { code, message } }`. |
| `ACTION_ERROR_MESSAGES` | 20 | Message français générique de chaque code. |
| [`ok`](../lib/action-result.ts:29) | 29 | Construit un résultat réussi. |
| [`fail`](../lib/action-result.ts:33) | 33 | Construit un refus, avec le message générique du code si aucun message n'est fourni. |
| [`firstIssueMessage`](../lib/action-result.ts:39) | 39 | Premier message d'une erreur Zod, avec repli générique. |

### `lib/run-action.ts`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| `describeError` | 5 | Nom et code éventuel d'une erreur, sans son message (qui peut contenir des données médicales). |
| [`runAction`](../lib/run-action.ts:21) | 21 | Exécute le corps d'une Server Action ; toute erreur levée devient `fail("internal")` et seul le type de l'erreur est journalisé. |

### `lib/time-zone.ts`

Sans import : utilisé par le serveur, le navigateur et le script de vérification exécuté par Node seul.

| Export / fonction | Ligne | Rôle |
| --- | ---: | --- |
| `DEFAULT_TIME_ZONE`, `MAX_TIME_ZONE_LENGTH` | 5 | `Europe/Paris` (repli) et 64 caractères au plus. |
| `formatter`, `localFields`, `offsetAt` | 16 | Formateur `Intl` mis en cache par fuseau, champs locaux d'un instant et décalage du fuseau à un instant. |
| [`isValidTimeZone`](../lib/time-zone.ts:57) | 57 | Vrai pour un nom de fuseau IANA reconnu, de 64 caractères au plus. |
| [`currentTimeZone`](../lib/time-zone.ts:68) | 68 | Fuseau du navigateur (ou du serveur), avec repli sur `Europe/Paris`. |
| [`localDateTime`](../lib/time-zone.ts:80) | 80 | Instant → `{ date: "AAAA-MM-JJ", time: "HH:MM" }` dans un fuseau. |
| [`zonedDateTimeToInstant`](../lib/time-zone.ts:93) | 93 | Date et heure locales dans un fuseau → instant, avec la règle de PostgreSQL aux changements d'heure (heure inexistante : décalage d'avant ; heure ambiguë : seconde occurrence). |

## Proxy

### `proxy.ts`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| `isProtected` | 11 | Vrai pour `/calendrier`, `/rendez-vous`, `/mes-traitements`, `/statistiques`, `/urgence/modifier` et `/parametres/*`. |
| [`proxy`](../proxy.ts:18) | 18 | Redirige vers `/connexion` une page privée demandée sans cookie de session ; sinon réécrit l'adresse vers `/{langue}/…` (cookie `langue`, puis `Accept-Language`, puis français) sans changer l'URL visible ni poser de cookie. |

`config.matcher` couvre toutes les pages, sauf `/api/`, `/_next/` et les fichiers statiques (adresse avec une extension).

## Règles pour ajouter une fonction

- Déterminer d'abord si la fonction relève d'une route, d'une feature, d'un composant partagé ou de l'infrastructure.
- Garder les fonctions qui accèdent à Prisma, Better Auth serveur ou aux secrets côté serveur.
- Valider les entrées dans les Server Actions avant toute écriture.
- Filtrer les données personnelles par l'utilisateur connecté.
- Ajouter la fonction dans cette documentation si elle est exportée ou structurante.
- Mettre à jour le nom et le rôle dans le commit proposé.
