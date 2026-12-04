# Référence des fonctions du site

Ce document recense les fonctions nommées et les handlers principaux du dossier `SITE`. Les callbacks anonymes utilisés directement dans JSX, comme `onClick={() => ...}` et `onChange={(event) => ...}`, sont regroupés dans la description de leur composant plutôt que listés individuellement.

## Vue d'ensemble

| Domaine | Emplacement | Responsabilité |
| --- | --- | --- |
| Routes | [`app/`](../app/) | Rend les pages et compose les layouts Next.js. |
| Authentification | [`features/auth/`](../features/auth/) | Crée les clients Better Auth et gère les formulaires/session. |
| Calendrier | [`features/calendar/`](../features/calendar/) | Affiche, valide, ajoute, supprime et exporte les crises. |
| Information | [`features/information/`](../features/information/) | Affiche les associations et l'annuaire des centres spécialisés. |
| Interface partagée | [`components/layout/`](../components/layout/) | Navigation et pied de page. |
| Infrastructure | [`lib/`](../lib/) | Connexion partagée à Prisma/Neon. |
| Proxy | [`proxy.ts`](../proxy.ts) | Protège la route `/calendrier` grâce au cookie de session. |

## Routes et pages

### `app/layout.tsx`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| [`RootLayout`](../app/layout.tsx:12) | 12 | Layout global de l'application : `<html lang="fr">`, `Navbar`, `<main>` et `Footer`. |

La constante `metadata` définit le titre (« Calendrier Épilepsie ») et la description globale du site. Aucune police web n'est chargée : le texte utilise la pile système définie dans `app/globals.css`.

### `app/page.tsx`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| [`HomePage`](../app/page.tsx:5) | 5 | Affiche l'accueil avec le calendrier en mode `demo` et le bouton de démarrage. |

### Pages statiques

| Fonction | Ligne | Fichier | Rôle |
| --- | ---: | --- | --- |
| [`AboutPage`](../app/about/page.tsx:2) | 2 | `app/about/page.tsx` | Page de présentation. |
| [`ContactPage`](../app/contact/page.tsx:2) | 2 | `app/contact/page.tsx` | Page de contact. |
| [`ConnexionPage`](../app/connexion/page.tsx:4) | 4 | `app/connexion/page.tsx` | Affiche `AuthForm` en mode connexion. |
| [`InscriptionPage`](../app/inscription/page.tsx:4) | 4 | `app/inscription/page.tsx` | Affiche `AuthForm` en mode inscription. |
| [`AssociationsPage`](../app/associations/page.tsx:12) | 12 | `app/associations/page.tsx` | Affiche les associations groupées par pays, avec navigation par ancres. |
| [`AnnuairePage`](../app/annuaire/page.tsx:12) | 12 | `app/annuaire/page.tsx` | Affiche les annuaires officiels et centres spécialisés groupés par pays. |

### `app/calendrier/page.tsx`

| Fonction | Ligne | Exécution | Rôle |
| --- | ---: | --- | --- |
| [`PersonalCalendar`](../app/calendrier/page.tsx:9) | 9 | Serveur | Vérifie la session, charge les crises de l'utilisateur avec Prisma et prépare le calendrier personnel. |
| [`CalendrierPage`](../app/calendrier/page.tsx:32) | 32 | Serveur | Rend la page `/calendrier` et son état de chargement `Suspense`. |

`PersonalCalendar` doit toujours filtrer les requêtes Prisma avec `session.user.id`.

### `app/parametres/compte/page.tsx`

| Fonction | Ligne | Exécution | Rôle |
| --- | ---: | --- | --- |
| [`AccountContent`](../app/parametres/compte/page.tsx:20) | 20 | Serveur | Vérifie la session, redirige vers `/connexion` sans session, affiche les informations du compte (email, nom, date de création) et les formulaires de la feature `account`. |
| [`GestionComptePage`](../app/parametres/compte/page.tsx:91) | 91 | Serveur | Rend la page `/parametres/compte` et son état de chargement `Suspense`. |

L'ancienne adresse `/compte` est redirigée vers `/parametres/compte` par `redirects()` dans [`next.config.ts`](../next.config.ts).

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
| `auth` | Instance serveur Better Auth configurée avec l'adaptateur Prisma PostgreSQL, l'authentification email/mot de passe et la limite de débit stockée en base (5 connexions/min par IP). |

### `features/auth/auth-client.ts`

| Export | Rôle |
| --- | --- |
| `authClient` | Instance Better Auth utilisable dans les Client Components. |

### `features/auth/AuthForm.tsx`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| [`AuthForm`](../features/auth/AuthForm.tsx:8) | 8 | Composant client partagé pour l'inscription et la connexion. |
| `handleSubmit` | 17 | Soumet les identifiants à Better Auth, affiche les erreurs et redirige vers `/calendrier` après succès. |

Le prop `mode` vaut `"signin"` ou `"signup"`. Les callbacks `onChange` mettent à jour le nom, l'email et le mot de passe.

### `features/auth/StartCalendarButton.tsx`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| [`StartCalendarButton`](../features/auth/StartCalendarButton.tsx:8) | 8 | Affiche un accès direct au calendrier si l'utilisateur est connecté, sinon un choix entre connexion et inscription. |

Le composant utilise `authClient.useSession()` et son état local `open` pour afficher le menu d'accès.

### `features/auth/SignOutButton.tsx`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| [`SignOutButton`](../features/auth/SignOutButton.tsx:7) | 7 | Bouton de déconnexion partagé (props `label` et `className`). Utilisé par `Navbar` et la page `/parametres/compte`. |
| `handleSignOut` | 11 | Appelle `authClient.signOut()` puis fait une navigation complète vers `/`. |

## Compte

### `features/account/actions.ts`

| Fonction | Ligne | Exécution | Rôle |
| --- | ---: | --- | --- |
| `ActionResult` | 13 | Type | `{ ok: true }` ou `{ ok: false; error: string }` : seule réponse renvoyée au navigateur. |
| `requireSession` | 18 | Serveur | Vérifie la session et lève `Non connecté` si elle est absente. |
| [`exportMyData`](../features/account/actions.ts:24) | 24 | Serveur | Lit le profil, les crises et la fiche d'urgence de l'utilisateur connecté et renvoie l'export filtré. |
| [`updateMyProfile`](../features/account/actions.ts:46) | 46 | Serveur | Valide le nom puis le modifie avec `auth.api.updateUser`. Tout autre champ reçu est ignoré. |
| [`changeMyPassword`](../features/account/actions.ts:62) | 62 | Serveur | Valide les mots de passe, refuse le compte de développement, puis appelle `auth.api.changePassword` (vérification de l'ancien) et `auth.api.revokeOtherSessions` (autres appareils déconnectés, session courante conservée). |
| [`deleteMyAccount`](../features/account/actions.ts:99) | 99 | Serveur | Supprime le compte de la session après vérification du mot de passe par `auth.api.deleteUser`. |

### `features/account/validate.ts`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| [`validateName`](../features/account/validate.ts:15) | 15 | Nom non vide après `trim`, 50 caractères maximum, sans caractère de contrôle. |
| [`validatePasswordChange`](../features/account/validate.ts:28) | 28 | Ancien mot de passe présent, nouveau entre 8 et 128 caractères et différent de l'ancien. Ne renvoie que ces deux champs. |

Constantes exportées : `NAME_MAX_LENGTH`, `PASSWORD_MIN_LENGTH`, `PASSWORD_MAX_LENGTH`.

### Composants de la page

| Fonction | Ligne | Fichier | Rôle |
| --- | ---: | --- | --- |
| [`ProfileForm`](../features/account/ProfileForm.tsx:8) | 8 | `ProfileForm.tsx` | Formulaire du nom ; `handleSubmit` (16) valide, appelle `updateMyProfile`, affiche la confirmation ou l'erreur et rafraîchit la page. |
| [`ChangePasswordForm`](../features/account/ChangePasswordForm.tsx:9) | 9 | `ChangePasswordForm.tsx` | Formulaire du mot de passe ; `handleSubmit` (21) contrôle la confirmation, appelle `changeMyPassword` et vide les champs après succès. |
| [`ExportButton`](../features/account/ExportButton.tsx:6) | 6 | `ExportButton.tsx` | `handleExport` (10) appelle `exportMyData` et télécharge le fichier JSON. |
| [`DeleteAccountForm`](../features/account/DeleteAccountForm.tsx:7) | 7 | `DeleteAccountForm.tsx` | Fenêtre de confirmation ; `handleConfirm` (19) appelle `deleteMyAccount` puis revient à `/`. |

## Calendrier et crises

### `features/calendar/actions.ts`

| Fonction | Ligne | Exécution | Rôle |
| --- | ---: | --- | --- |
| `requireUserId` | 35 | Serveur | Vérifie la session et renvoie l'identifiant de l'utilisateur connecté. Lève une erreur si aucune session n'existe. |
| `validateInput` | 42 | Serveur | Valide et normalise les champs d'une crise (ajout et modification). |
| [`addSeizure`](../features/calendar/actions.ts:57) | 57 | Serveur | Applique la limite de débit (30 appels/min), valide les champs, refuse au-delà de 10 000 crises, puis enregistre la crise de l'utilisateur courant. Renvoie `{ ok: true, seizure }` ou `{ ok: false, error }`. |
| [`updateSeizure`](../features/calendar/actions.ts:77) | 77 | Serveur | Applique la limite de débit (30 appels/min, compteur distinct), valide les champs et modifie la crise filtrée par `id` + `userId`. Renvoie `{ ok: true, seizure }` ou `{ ok: false, error }`. |
| [`deleteSeizure`](../features/calendar/actions.ts:94) | 94 | Serveur | Supprime uniquement la crise correspondant à l'id fourni et à l'utilisateur connecté. |

`addSeizure` et `updateSeizure` valident le format de la date, l'heure, le type et le déclencheur. La durée est limitée à 50 caractères et reçoit une valeur par défaut si elle est vide. Une entrée invalide lève une erreur ; une limite atteinte est renvoyée (`ok: false`) pour que son message reste lisible en production.

### `features/calendar/SeizureCalendar.tsx`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| [`SeizureCalendar`](../features/calendar/SeizureCalendar.tsx:27) | 27 | Composant client principal du calendrier, utilisable en mode `demo` ou `personal`. |
| `toKey` | 61 | Transforme un numéro de jour en clé `AAAA-MM-JJ`. |
| `seizuresOn` | 64 | Filtre et trie les crises d'une journée par heure. |
| `changeMonth` | 71 | Change le mois affiché et réinitialise la sélection et le formulaire. |
| `selectDay` | 80 | Sélectionne une journée et prépare l'affichage de ses crises. |
| `handleSave` | 115 | Ajoute ou modifie une crise en base en mode personnel (affiche le message du serveur si une limite est atteinte) ou en mémoire en mode démo. |
| `handleDelete` | 112 | Demande confirmation, supprime éventuellement en base puis retire la crise de l'état local. |
| `handleExport` | 126 | Sélectionne la période, prépare les données et lance l'export PDF. |

Les callbacks `onClick`, `onChange` et les fonctions de rendu des tableaux sont des fonctions inline liées à l'interface du calendrier.

### `features/calendar/export-pdf.ts`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| [`formatDate`](../features/calendar/export-pdf.ts:4) | 4 | Convertit une clé `AAAA-MM-JJ` en date lisible `JJ/MM/AAAA` sans décalage de fuseau. |
| [`dateKey`](../features/calendar/export-pdf.ts:9) | 9 | Convertit une date JavaScript en clé locale `AAAA-MM-JJ`. |
| `countBy` | 15 | Compte les crises par type ou par déclencheur et trie les résultats. |
| [`exportSeizuresPdf`](../features/calendar/export-pdf.ts:27) | 27 | Construit le PDF, ajoute le résumé et le tableau détaillé, puis déclenche son téléchargement. |

`jspdf` et `jspdf-autotable` sont chargés dynamiquement uniquement au moment de l'export.

### Données et options

| Export | Fichier | Rôle |
| --- | --- | --- |
| `fakeSeizures` | [`demo-data.ts`](../features/calendar/demo-data.ts) | Données fictives du calendrier d'accueil. |
| `SEIZURE_TYPES` | [`options.ts`](../features/calendar/options.ts) | Types de crises disponibles dans le formulaire. |
| `SEIZURE_TRIGGERS` | [`options.ts`](../features/calendar/options.ts) | Déclencheurs disponibles dans le formulaire. |
| `Seizure` | [`types.ts`](../features/calendar/types.ts) | Type partagé d'une crise. |
| `SeizureActionResult` | [`types.ts`](../features/calendar/types.ts) | Résultat de `addSeizure` et `updateSeizure` : `{ ok: true, seizure }` ou `{ ok: false, error }`. |
| `MAX_SEIZURES_PER_USER`, `SEIZURE_LIMIT_MESSAGE`, `SEIZURE_WRITE_RATE_LIMIT` | [`limits.ts`](../features/calendar/limits.ts) | Plafond de 10 000 crises par utilisateur, son message, et limite de 30 écritures par minute. |

## Fiche d'urgence

### `features/emergency/actions.ts`

| Fonction | Ligne | Exécution | Rôle |
| --- | ---: | --- | --- |
| [`saveEmergencyCard`](../features/emergency/actions.ts:26) | 26 | Serveur | Vérifie la session, applique la limite de débit (10 appels/min), valide les champs et enregistre la fiche (`upsert`). Renvoie `{ ok: true }` ou `{ ok: false, error }`. |

| Export | Fichier | Rôle |
| --- | --- | --- |
| `EmergencyCardSaveResult` | [`types.ts`](../features/emergency/types.ts) | Résultat de `saveEmergencyCard`. |
| `EMERGENCY_CARD_RATE_LIMIT` | [`limits.ts`](../features/emergency/limits.ts) | 10 enregistrements par minute et par utilisateur. |
| [`EmergencyCardForm`](../features/emergency/EmergencyCardForm.tsx:21) | `EmergencyCardForm.tsx` | `handleSubmit` (26) appelle `saveEmergencyCard`, affiche le message en cas de refus, sinon revient à `/urgence`. |

## Information

### `features/information/AssociationCard.tsx`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| [`AssociationCard`](../features/information/AssociationCard.tsx:4) | 4 | Carte d'une association : description, lien officiel et date de vérification. |

### `features/information/DirectoryCard.tsx`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| [`DirectoryCard`](../features/information/DirectoryCard.tsx:5) | 5 | Carte d'un annuaire ou d'un centre, avec son type affiché en texte. |

### `features/information/format.ts`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| [`formatDate`](../features/information/format.ts:2) | 2 | Convertit une clé `AAAA-MM-JJ` en `JJ/MM/AAAA` sans décalage de fuseau. |

### Données

| Export | Fichier | Rôle |
| --- | --- | --- |
| `ASSOCIATIONS` | [`associations.ts`](../features/information/associations.ts) | Liste des associations par pays. |
| `DIRECTORY` | [`directory.ts`](../features/information/directory.ts) | Annuaires officiels et centres spécialisés. |
| `DIRECTORY_KIND_LABELS` | [`directory.ts`](../features/information/directory.ts) | Libellés des types de fiche de l'annuaire. |
| `COUNTRIES` | [`countries.ts`](../features/information/countries.ts) | Pays affichés et leur libellé. |
| `Association`, `DirectoryEntry`, `DirectoryKind`, `Country` | [`types.ts`](../features/information/types.ts) | Types partagés de la feature. |

## Composants partagés

### `components/layout/Navbar.tsx`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| [`Navbar`](../components/layout/Navbar.tsx:9) | 9 | Affiche la navigation et adapte les liens selon la session courante. La déconnexion utilise `SignOutButton`. |

`Navbar` est un Client Component car il utilise `authClient.useSession()` et des événements navigateur.

### `components/layout/Footer.tsx`

| Fonction | Ligne | Exécution | Rôle |
| --- | ---: | --- | --- |
| `getYear` | 4 | Serveur | Fournit l'année affichée dans le footer. |
| [`Footer`](../components/layout/Footer.tsx:9) | 9 | Serveur | Affiche le pied de page commun. |

### `lib/prisma.ts`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| `createClient` | 7 | Crée un `PrismaClient` avec l'adaptateur Neon et `DATABASE_URL`. |

| Export | Rôle |
| --- | --- |
| `prisma` | Instance Prisma partagée, conservée sur `globalThis` en développement pour éviter les connexions multiples pendant le hot reload. |

### `lib/rate-limit.ts`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| [`consumeRateLimit`](../lib/rate-limit.ts:23) | 23 | Compte un appel `(userId, action)` dans la table `ActionRateLimit` (fenêtre fixe, requête SQL atomique, horloge de la base) et renvoie `true` si le nombre d'appels reste sous `max`. |

| Export | Rôle |
| --- | --- |
| `RateLimitRule` | `{ max, windowSeconds }`. |
| `RATE_LIMIT_MESSAGE` | Message affiché quand la limite de débit est atteinte. |

## Proxy

### `proxy.ts`

| Fonction | Ligne | Rôle |
| --- | ---: | --- |
| [`proxy`](../proxy.ts:5) | 5 | Vérifie le cookie de session et redirige vers `/connexion` si une page privée est demandée sans session. |

La configuration `config.matcher` limite le proxy à `/calendrier`, `/statistiques`, `/parametres/:path*` et `/urgence/modifier`.

## Règles pour ajouter une fonction

- Déterminer d'abord si la fonction relève d'une route, d'une feature, d'un composant partagé ou de l'infrastructure.
- Garder les fonctions qui accèdent à Prisma, Better Auth serveur ou aux secrets côté serveur.
- Valider les entrées dans les Server Actions avant toute écriture.
- Filtrer les données personnelles par l'utilisateur connecté.
- Ajouter la fonction dans cette documentation si elle est exportée ou structurante.
- Mettre à jour le nom et le rôle dans le commit proposé.