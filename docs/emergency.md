# Feature Emergency

Cette feature gère la fiche d'urgence : un document imprimable qui indique aux témoins d'une crise les gestes à faire, les gestes à éviter et les personnes à contacter.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| [`types.ts`](../features/emergency/types.ts) | Type `EmergencyCardData`, gestes par défaut (`DEFAULT_DO_LIST`, `DEFAULT_DONT_LIST`) et fiche vierge `BLANK_EMERGENCY_CARD`. |
| [`actions.ts`](../features/emergency/actions.ts) | Server Action `saveEmergencyCard` : vérifie la session, valide puis enregistre la fiche (`upsert`). |
| [`EmergencyCardView.tsx`](../features/emergency/EmergencyCardView.tsx) | Affichage imprimable de la fiche. Avec `blank`, les champs vides deviennent des lignes à remplir à la main. |
| [`EmergencyCardForm.tsx`](../features/emergency/EmergencyCardForm.tsx) | Client Component : formulaire de saisie de la fiche. |
| [`PrintButton.tsx`](../features/emergency/PrintButton.tsx) | Client Component : bouton qui appelle `window.print()`. |
| [`LoginPrompt.tsx`](../features/emergency/LoginPrompt.tsx) | Invitation à se connecter affichée aux visiteurs, masquée à l'impression. |

## Routes associées

| Route | Fichier | Accès |
| --- | --- | --- |
| `/urgence` | [`app/urgence/page.tsx`](../app/urgence/page.tsx) | Public. Visiteur : fiche vierge à imprimer. Connecté : sa fiche, ou redirection vers `/urgence/modifier` si elle n'existe pas encore. |
| `/urgence/modifier` | [`app/urgence/modifier/page.tsx`](../app/urgence/modifier/page.tsx) | Privé. Formulaire pré-rempli avec la fiche existante ou des valeurs par défaut. |

Le bouton « Urgence » du footer ([`EmergencyButton`](../components/layout/EmergencyButton.tsx)) mène à `/urgence`.

## Données

La fiche est stockée dans le modèle Prisma `EmergencyCard` (une fiche au maximum par utilisateur, `userId` unique, suppression en cascade avec le compte).

`saveEmergencyCard` :

1. récupère l'utilisateur depuis la session serveur, jamais depuis le navigateur ;
2. nettoie chaque champ (`trim`) et applique une longueur maximale par champ ;
3. exige le nom complet ;
4. vérifie le format des numéros de téléphone ;
5. crée ou met à jour la fiche de l'utilisateur.

## Impression

Les éléments d'interface (navigation, footer, boutons, invitation) utilisent `print:hidden`. La fiche est limitée à une largeur A4 (`max-w-[190mm]`) et rappelle qu'elle ne constitue pas un avis médical.

## Tests

| Fichier | Couverture |
| --- | --- |
| [`EmergencyCardView.test.tsx`](../features/emergency/EmergencyCardView.test.tsx) | Rendu de la fiche remplie et de la fiche vierge. |
| [`e2e/acces-prive.spec.ts`](../e2e/acces-prive.spec.ts) | Fiche vierge accessible aux visiteurs, modification protégée. |
