# Dossier `components`

Le dossier `components` contient les composants d'interface réutilisables à l'échelle de l'application. Les composants liés à une fonctionnalité métier restent dans le dossier [`../features/`](../features/), afin de garder chaque feature autonome.

## Arborescence

```text
components/
├─ README.md
├─ layout/
│  ├─ Navbar.tsx
│  ├─ Navbar.test.tsx
│  ├─ UserMenu.tsx
│  ├─ UserMenu.test.tsx
│  ├─ Footer.tsx
│  ├─ EmergencyButton.tsx
│  ├─ LanguageSwitcher.tsx
│  ├─ LanguageSwitcher.test.tsx
│  ├─ ThemeToggle.tsx
│  └─ ThemeToggle.test.tsx
└─ ui/
   └─ Dialog.tsx
```

## Composants disponibles

| Composant | Rôle | Type |
| --- | --- | --- |
| [`layout/Navbar.tsx`](../components/layout/Navbar.tsx) | Navigation principale, liens publics et état de connexion. | Client Component |
| [`layout/UserMenu.tsx`](../components/layout/UserMenu.tsx) | Menu déroulant ouvert par l'image de l'utilisateur connecté. | Client Component |
| [`layout/Footer.tsx`](../components/layout/Footer.tsx) | Pied de page : copyright, sélecteur de langue, bouton d'urgence et liens (À propos, Contact, Statistiques globales, Mentions légales, Confidentialité). | Server Component |
| [`layout/LanguageSwitcher.tsx`](../components/layout/LanguageSwitcher.tsx) | Sélecteur de langue (pied de page et gestion du compte) : appelle l'action `changeLanguage`, puis recharge la page dans la nouvelle langue. | Client Component |
| [`layout/ThemeToggle.tsx`](../components/layout/ThemeToggle.tsx) | Bouton à bascule thème clair / thème sombre (barre de navigation et gestion du compte) : changement immédiat, choix mémorisé par [`lib/theme`](../lib/theme/README.md). | Client Component |
| [`layout/EmergencyButton.tsx`](../components/layout/EmergencyButton.tsx) | Lien vers `/urgence`, affiché au centre du footer. | Server Component |
| [`ui/Dialog.tsx`](../components/ui/Dialog.tsx) | Fenêtre modale générique basée sur `<dialog>`. | Client Component |

## Utilisation

Les composants de layout sont utilisés dans [`../app/[locale]/layout.tsx`](../app/[locale]/layout.tsx), ce qui les rend disponibles sur toutes les routes :

```tsx
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>
        <Navbar />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
```

La navigation et le footer sont masqués à l'impression (`print:hidden`), notamment pour la fiche d'urgence.

## Navigation

[`Navbar.tsx`](../components/layout/Navbar.tsx) utilise `authClient.useSession()` et doit donc rester un Client Component.

- Toujours visibles : Accueil, Articles, Associations, Annuaire, Traitements, À propos, Contact et le bouton du thème (`ThemeToggle`).
- Connecté : Mon calendrier, Rendez-vous, Mes traitements, Statistiques, le menu utilisateur (seul accès à la gestion du compte `/parametres/compte`) et le bouton « Déconnexion » ([`SignOutButton`](../features/auth/SignOutButton.tsx)).
- Non connecté : Connexion et Inscription.
- Pendant le chargement de la session, un espace réservé évite un clignotement.
- La déconnexion fait une navigation complète vers `/` pour vider l'état du navigateur.

## Menu utilisateur

[`UserMenu.tsx`](../components/layout/UserMenu.tsx) affiche l'image `public/utilisateur-connecte.svg`. Un clic ouvre un menu vers le calendrier, les rendez-vous médicaux, les traitements (`/mes-traitements`), les statistiques, la fiche d'urgence, les articles et la gestion du compte (`/parametres/compte`).

Le menu se ferme au second clic, au clic extérieur, avec Échap (le focus revient sur le bouton), quand le focus clavier en sort ou au clic sur un lien. Le bouton porte `aria-expanded`, `aria-controls` et `aria-label`.

## Thème clair et sombre

[`ThemeToggle.tsx`](../components/layout/ThemeToggle.tsx) est un bouton à bascule : son nom reste « Thème sombre » et `aria-pressed` indique s'il est actif. Dans la barre, il n'affiche qu'une icône (lune en clair, soleil en sombre) avec `aria-label` et `title` ; avec `showLabel` (gestion du compte), le libellé est visible. Le thème change sans rechargement et tous les boutons de la page restent synchronisés.

Les composants n'écrivent que des classes `dark:` à côté de leurs couleurs claires ; elles suivent le thème choisi, pas le réglage du système. Détails et repères de couleurs : [`lib/theme/README.md`](../lib/theme/README.md).

## Fenêtre modale `Dialog`

[`Dialog.tsx`](../components/ui/Dialog.tsx) encapsule le `<dialog>` natif :

- le parent garde l'état `open` et reçoit `onClose` ;
- props : `title`, `eyebrow` (petit texte au-dessus du titre), `footer` (boutons), `size` (`"sm"` ou `"md"`), `closeLabel` ;
- fermeture par la croix, Échap ou un clic sur le fond ;
- l'élément portant `data-autofocus` reçoit le focus à l'ouverture.

Utilisée par la confirmation de suppression d'une crise ([`calendar`](../features/calendar/README.md)), la lecture d'un article ([`articles`](../features/articles/README.md)) et la suppression du compte ([`account`](../features/account/README.md)).

## Tests

- [`Navbar.test.tsx`](../components/layout/Navbar.test.tsx) : affichage selon l'état de la session.
- [`UserMenu.test.tsx`](../components/layout/UserMenu.test.tsx) : ouverture, fermeture, navigation clavier et attributs ARIA.
- [`ThemeToggle.test.tsx`](../components/layout/ThemeToggle.test.tsx) : bascule, `aria-pressed`, mémorisation, synchronisation et traduction.
- [`e2e/theme.spec.ts`](../e2e/theme.spec.ts) : thème dans le navigateur (défaut, bascule, persistance, absence de flash).
- [`e2e/menu-utilisateur.spec.ts`](../e2e/menu-utilisateur.spec.ts) : menu dans le navigateur, y compris sur mobile.

## Organisation des composants

Ajouter un composant dans `components` lorsqu'il est partagé par plusieurs pages ou features et qu'il ne porte pas une logique métier spécifique. Les composants propres à une fonctionnalité vont dans la feature concernée sous [`../features/`](../features/) : par exemple `AuthForm` dans `auth`, `SeizureCalendar` dans `calendar`.

## Langues

Les textes des composants viennent des dictionnaires de [`../lib/i18n/`](../lib/i18n/README.md) : `useI18n()` dans un Client Component (`Navbar`, `UserMenu`, `Dialog`, `LanguageSwitcher`, `ThemeToggle`), `getI18n()` dans un Server Component (`Footer`, `EmergencyButton`). Sans fournisseur, `useI18n()` renvoie le français : les tests de composants n'ont rien à configurer. Le libellé par défaut du bouton de fermeture de `Dialog` est `t.common.close`.

## Conventions

- Utiliser l'alias `@/` pour les imports internes.
- Les composants sont des Server Components par défaut.
- Ajouter `"use client"` uniquement pour l'état, les effets, les événements navigateur ou les hooks client.
- Garder les composants génériques et réutilisables dans ce dossier.
- Garder les accès à Prisma et les données privées côté serveur.
- Ajouter une `aria-label` aux boutons qui n'ont pas de texte visible.
