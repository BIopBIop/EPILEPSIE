# Feature Emergency

Cette feature gère la fiche d'urgence : un document imprimable qui indique aux témoins d'une crise les gestes à faire, les gestes à éviter et les personnes à contacter.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| [`types.ts`](../features/emergency/types.ts) | Type `EmergencyCardData`, gestes par défaut (`DEFAULT_DO_LIST`, `DEFAULT_DONT_LIST`) et fiche vierge `BLANK_EMERGENCY_CARD`. |
| [`actions.ts`](../features/emergency/actions.ts) | Server Action `saveEmergencyCard` : vérifie la session, applique la limite de débit, puis appelle la logique métier. Renvoie un `ActionResult`. |
| [`service.ts`](../features/emergency/service.ts) | Logique métier sans Next.js ni Prisma : `saveCard` et le contrat `EmergencyCardRepository`. |
| [`repository.ts`](../features/emergency/repository.ts) | Accès aux données : `prismaEmergencyCardRepository` (`upsert` sur le `userId` de la session). |
| [`schemas.ts`](../features/emergency/schemas.ts) | Schéma Zod `emergencyCardSchema`, partagé par le formulaire et le serveur. |
| [`limits.ts`](../features/emergency/limits.ts) | Limite de débit de l'enregistrement (`EMERGENCY_CARD_RATE_LIMIT` : 10 appels par minute). |
| [`EmergencyCardView.tsx`](../features/emergency/EmergencyCardView.tsx) | Affichage imprimable de la fiche. Avec `blank`, les champs vides deviennent des lignes à remplir à la main. |
| [`EmergencyCardForm.tsx`](../features/emergency/EmergencyCardForm.tsx) | Client Component : formulaire de saisie de la fiche, validé avec `emergencyCardSchema` avant l'envoi. |
| [`PrintButton.tsx`](../features/emergency/PrintButton.tsx) | Client Component : bouton qui appelle `window.print()`. |
| [`LoginPrompt.tsx`](../features/emergency/LoginPrompt.tsx) | Invitation à se connecter affichée aux visiteurs, masquée à l'impression. |
| [`EmergencyGuide.tsx`](../features/emergency/EmergencyGuide.tsx) | Server Component « Témoin d'une crise ? Les bons gestes » : quand appeler le 15 ou le 112, quatre étapes, boutons d'appel `tel:` sur téléphone. Exporte les numéros `SAMU` et `EUROPEAN_EMERGENCY`, réutilisés par la page Contact. Affiché sur l'accueil (avec un lien vers `/urgence`) et sous la fiche de `/urgence` (`showFullLink={false}`, masqué à l'impression). Aucune donnée personnelle. |

## Routes associées

| Route | Fichier | Accès |
| --- | --- | --- |
| `/urgence` | [`app/[locale]/urgence/page.tsx`](../app/[locale]/urgence/page.tsx) | Public. Visiteur : fiche vierge à imprimer. Connecté : sa fiche, ou redirection vers `/urgence/modifier` si elle n'existe pas encore. |
| `/urgence/modifier` | [`app/[locale]/urgence/modifier/page.tsx`](../app/[locale]/urgence/modifier/page.tsx) | Privé. Formulaire pré-rempli avec la fiche existante ou des valeurs par défaut. |

Le bouton « Urgence » de la barre de navigation ([`Navbar`](../components/layout/Navbar.tsx)) mène à `/urgence`, sur toutes les pages.

## Données

La fiche est stockée dans le modèle Prisma `EmergencyCard` (une fiche au maximum par utilisateur, `userId` unique, suppression en cascade avec le compte).

`saveEmergencyCard` :

1. récupère l'utilisateur depuis la session serveur, jamais depuis le navigateur ;
2. applique la limite de 10 enregistrements par minute (compteur en base, voir [`lib/rate-limit.ts`](../lib/rate-limit.ts)) ;
3. valide la fiche avec `emergencyCardSchema` ([`schemas.ts`](../features/emergency/schemas.ts)) : `trim`, longueur maximale par champ, nom complet obligatoire, format des téléphones, champs inconnus retirés ;
4. crée ou met à jour la fiche de l'utilisateur et renvoie `{ ok: true, data: null }`.

Comme les actions du calendrier, elle renvoie le type unique `ActionResult` de [`lib/action-result.ts`](../lib/action-result.ts) et ne lève jamais d'erreur vers le navigateur : `unauthenticated`, `invalid_input` (message du champ fautif, par exemple « Nom complet : 100 caractères au maximum. »), `rate_limited` ou `internal` (message générique, erreur journalisée sans son contenu). `EmergencyCardForm` affiche `error.message`.

## Impression

Les éléments d'interface (navigation, footer, boutons, invitation) utilisent `print:hidden`. La fiche est limitée à une largeur A4 (`max-w-[190mm]`) et rappelle qu'elle ne constitue pas un avis médical.

## Langue

La fiche et son formulaire lisent leurs textes dans le dictionnaire (`t.emergency`). Les listes « Gestes à faire » et « Gestes à éviter » proposées par défaut (fiche vierge, première saisie) sont celles de la langue de la page. Une fois enregistrées, elles appartiennent à l'utilisateur et ne sont plus traduites. `EmergencyCardView` reçoit `i18n` (français par défaut).

## Tests

| Fichier | Couverture |
| --- | --- |
| [`EmergencyCardView.test.tsx`](../features/emergency/EmergencyCardView.test.tsx) | Rendu de la fiche remplie et de la fiche vierge. |
| [`EmergencyCardForm.test.tsx`](../features/emergency/EmergencyCardForm.test.tsx) | Affichage du message de chaque code d'erreur, validation avant envoi, erreur réseau. |
| [`schemas.test.ts`](../features/emergency/schemas.test.ts) | Longueurs limites, nom obligatoire, champ manquant ou non textuel, téléphones, champs inconnus retirés. |
| [`actions.test.ts`](../features/emergency/actions.test.ts) | Codes `unauthenticated`, `invalid_input`, `rate_limited` et `internal`, `userId` imposé par la session, journal sans donnée de la fiche. |
| [`e2e/acces-prive.spec.ts`](../e2e/acces-prive.spec.ts) | Fiche vierge accessible aux visiteurs, modification protégée. |
