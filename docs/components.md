# Dossier `components`

Le dossier `components` contient les composants d'interface réutilisables à l'échelle de l'application : la mise en page du site (`layout/`) et le **système de design** (`ui/`), une bibliothèque de briques visuelles sans logique métier, utilisée par toutes les pages et toutes les features (issue #85).

Les composants liés à une fonctionnalité métier restent dans le dossier [`../features/`](../features/), afin de garder chaque feature autonome : une feature **assemble** les briques de `ui/`, elle ne redéfinit pas de bouton, de carte ou de champ.

## Arborescence

```text
components/
├─ README.md
├─ layout/                      # Cadre commun à toutes les pages
│  ├─ Navbar.tsx                # Barre de navigation (desktop et menu mobile)
│  ├─ Navbar.test.tsx
│  ├─ Logo.tsx                  # Pictogramme, nom et slogan, lien vers l'accueil
│  ├─ UserMenu.tsx              # Menu du compte (avatar), dont la déconnexion
│  ├─ UserMenu.test.tsx
│  ├─ Footer.tsx                # Pied de page
│  ├─ LanguageSwitcher.tsx      # Choix de la langue (bouton « FR » ou liste)
│  ├─ LanguageSwitcher.test.tsx
│  ├─ ThemeToggle.tsx           # Bascule thème clair / sombre
│  └─ ThemeToggle.test.tsx
└─ ui/                          # Système de design : briques sans logique métier
   ├─ cn.ts                     # Assemblage de classes
   ├─ Icon.tsx                  # Jeu d'icônes SVG
   ├─ Button.tsx                # Boutons et liens en forme de bouton
   ├─ Card.tsx                  # Card et Panel (section titrée)
   ├─ Badge.tsx                 # Pastille
   ├─ IconTile.tsx              # Icône sur fond coloré
   ├─ Alert.tsx                 # Alert (encadré) et FormMessage (ligne sous un formulaire)
   ├─ Field.tsx                 # Champs de formulaire
   ├─ Layout.tsx                # Container, Page, PageHeader, Section, SectionHeading
   ├─ LinkCard.tsx              # LinkCard et FeatureCard
   ├─ StatCard.tsx              # Chiffre clé d'un tableau de bord
   ├─ EmptyState.tsx            # Liste vide
   ├─ Dialog.tsx                # Fenêtre modale
   ├─ ConfirmDialog.tsx         # Confirmation d'une action définitive
   ├─ ConfirmDialog.test.tsx
   ├─ MonthCalendar.tsx         # Grille d'un mois
   ├─ MonthCalendar.test.tsx
   └─ useDismiss.ts             # Fermeture d'un menu (clic extérieur, Échap, focus)
```

## Principes du système de design

1. **Couleurs sémantiques uniquement.** Les composants n'écrivent jamais `bg-white`, `text-zinc-600` ou `dark:…` : ils utilisent des jetons (`bg-surface`, `text-ink-muted`, `border-line`, `bg-brand`…) définis dans [`app/globals.css`](../app/globals.css). Les valeurs claires et sombres sont au même endroit ; un composant est donc juste dans les deux thèmes sans effort. Liste des jetons : [`lib/theme/README.md`](../lib/theme/README.md).
2. **Une seule source par style.** `buttonClasses`, `cardClasses`, `controlClasses`, `labelClasses` renvoient les classes d'un élément : on les réutilise même sur un élément qui n'est pas le composant (lien externe en forme de bouton, `<label>` personnalisé…).
3. **Éléments natifs.** `Input`, `Select`, `Textarea`, `Button` acceptent toutes les propriétés de l'élément HTML (`value`, `onChange`, `aria-describedby`, `disabled`…) : rien n'est caché derrière une API maison.
4. **Accessibilité intégrée.** `Panel` et `Section` sont des `<section aria-labelledby>`, `FormMessage` choisit `role="alert"` ou `role="status"`, `ConfirmDialog` met le focus sur « Annuler », `MonthCalendar` exige un nom accessible complet pour chaque jour (l'information ne passe jamais par la couleur seule).
5. **Aucun texte en dur.** Les composants reçoivent leurs textes en props (`title`, `label`, `previousLabel`…) ou les lisent dans les dictionnaires (`ConfirmDialog` : « Annuler », « Supprimer »).
6. **Server Components par défaut.** Seuls `Dialog`, `ConfirmDialog`, `MonthCalendar` et `useDismiss` sont côté client ; les autres s'utilisent dans les deux mondes.

## Briques du système de design (`ui/`)

| Composant | Rôle | Principales props | Type |
| --- | --- | --- | --- |
| [`cn.ts`](../components/ui/cn.ts) | Joint des classes en ignorant `false`, `null`, `undefined`. | `cn("a", cond && "b")` | Fonction |
| [`Icon.tsx`](../components/ui/Icon.tsx) | Icône SVG décorative (`aria-hidden`), taille `1em`, couleur `currentColor`. Type `IconName`. | `name`, `className` | Server/Client |
| [`Button.tsx`](../components/ui/Button.tsx) | `Button` (action), `ButtonLink` (lien interne), `buttonClasses()`. | `variant` (`primary`, `secondary`, `ghost`, `danger`, `danger-outline`, `link`), `size` (`sm`, `md`, `lg`, `icon`, `icon-sm`), `block`, `icon`, `iconAfter` | Server/Client |
| [`Card.tsx`](../components/ui/Card.tsx) | `Card` (boîte, polymorphe avec `as`), `Panel` (section titrée h2/h3 avec description et actions), `cardClasses()`. | `tone` (`default`, `muted`, `brand`, `danger`, `warning`), `padding`, `raised` ; `Panel` : `id`, `title`, `description`, `actions`, `headingLevel`, `sectionId` | Server/Client |
| [`Badge.tsx`](../components/ui/Badge.tsx) | Pastille (« Exemple », catégorie d'un centre). | `tone`, `icon` | Server/Client |
| [`IconTile.tsx`](../components/ui/IconTile.tsx) | Icône sur carré coloré (logo, cartes de fonctionnalités). | `name`, `tone` (`brand`, `orange`, `green`, `red`, `neutral`), `size` | Server/Client |
| [`Alert.tsx`](../components/ui/Alert.tsx) | `Alert` : encadré avec icône ; `FormMessage` : erreur (`role="alert"`) ou succès (`role="status"`, coche). | `tone`, `role`, `title` ; `FormMessage` : `tone`, `id` | Server/Client |
| [`Field.tsx`](../components/ui/Field.tsx) | `Input`, `Select`, `Textarea`, `Choice` (case ou radio + libellé), `Field` (libellé + champ + aide), `Fieldset`, `controlClasses`, `labelClasses`, `hintClasses`. | `Field` : `label`, `hint`, `hintId` ; `Fieldset` : `legend`, `hint`, `boxed` | Server/Client |
| [`Layout.tsx`](../components/ui/Layout.tsx) | `Container` (largeurs `sm`, `md`, `lg`, `xl`), `Page` (gabarit d'une page annexe : h1, introduction, actions), `PageHeader`, `Section` (bloc h2 pleine largeur), `SectionHeading`. | `Page` : `title`, `intro`, `eyebrow`, `actions`, `headerExtra`, `width`, `lang` | Server/Client |
| [`LinkCard.tsx`](../components/ui/LinkCard.tsx) | `LinkCard` (carte cliquable vers une page) et `FeatureCard` (carte de fonctionnalité). | `LinkCard` : `href`, `icon`, `title`, `description` ; `FeatureCard` : `icon`, `tone`, `title`, `children` | Server/Client |
| [`StatCard.tsx`](../components/ui/StatCard.tsx) | Chiffre clé : libellé, grande valeur, précision. | `label`, `value`, `hint` | Server/Client |
| [`EmptyState.tsx`](../components/ui/EmptyState.tsx) | Message d'une liste vide, encadré pointillé, action facultative. | `icon`, `action`, `children` | Server/Client |
| [`Dialog.tsx`](../components/ui/Dialog.tsx) | Fenêtre modale basée sur `<dialog>`. | `open`, `onClose`, `title`, `eyebrow`, `footer`, `size`, `closeLabel` | Client |
| [`ConfirmDialog.tsx`](../components/ui/ConfirmDialog.tsx) | Confirmation d'une suppression : « Annuler » (focus) + bouton rouge, état en cours, erreur. | `open`, `onClose`, `onConfirm`, `title`, `pending`, `error`, `confirmLabel`, `pendingLabel` | Client |
| [`MonthCalendar.tsx`](../components/ui/MonthCalendar.tsx) | Grille d'un mois (lundi en premier) : navigation, jours voisins grisés, points colorés, contours, jour choisi, aujourd'hui. `dayKey(year, month, day)` → `AAAA-MM-JJ`. | `year`, `month`, `intlLocale`, `onMonthChange`, `selected`, `onSelect`, `getDay(key) → { markers, outline, label }`, `today`, `badge`, `summary` | Client |
| [`useDismiss.ts`](../components/ui/useDismiss.ts) | Ferme un menu au clic extérieur, avec Échap (focus rendu au bouton) ou quand le focus sort. | `useDismiss(open, close, containerRef, triggerRef?)` | Hook client |

### Exemples

Une page annexe :

```tsx
import { Page } from "@/components/ui/Layout";
import { Panel } from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";

<Page title={t.stats.title} intro={t.stats.intro} width="lg">
  <Panel id="stats-par-mois" title={t.stats.perMonth}>
    {items.length === 0 ? <EmptyState icon="chart">{t.stats.empty}</EmptyState> : <Chart />}
  </Panel>
</Page>
```

Un formulaire :

```tsx
import { Field, Input } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { FormMessage } from "@/components/ui/Alert";

<Field label={f.time} hint={f.timeHelp} hintId={hintId}>
  <Input type="time" value={time} onChange={…} aria-describedby={hintId} />
</Field>
{error && <FormMessage tone="error">{error}</FormMessage>}
<Button type="submit" disabled={saving}>{saving ? t.common.saving : t.common.save}</Button>
```

Un lien externe qui ressemble à un bouton :

```tsx
<a href={url} target="_blank" rel="noopener noreferrer" className={buttonClasses({ variant: "secondary" })}>…</a>
```

### Ajouter une brique

- La placer dans `ui/` seulement si elle n'a **aucune** logique métier (pas de crise, de rendez-vous, de session) et qu'elle sert, ou servira, à plusieurs features.
- N'utiliser que des jetons de couleur ; si un jeton manque, l'ajouter dans `app/globals.css` (clair **et** sombre) et le documenter dans [`lib/theme/README.md`](../lib/theme/README.md).
- Recevoir les textes en props, avec des noms explicites (`previousLabel`, `closeLabel`).
- Documenter la brique dans ce tableau, dans [`docs/components.md`](./components.md) et dans [`docs/functions.md`](./functions.md).

## Mise en page du site (`layout/`)

| Composant | Rôle | Type |
| --- | --- | --- |
| [`layout/Navbar.tsx`](../components/layout/Navbar.tsx) | Barre collante : logo, liens publics, bouton Urgence, langue, thème et actions de compte ; menu mobile repliable. | Client Component |
| [`layout/Logo.tsx`](../components/layout/Logo.tsx) | Pictogramme, nom et slogan, lien vers l'accueil (textes `t.brand` passés en props). | Server/Client |
| [`layout/UserMenu.tsx`](../components/layout/UserMenu.tsx) | Menu du compte ouvert par l'avatar : pages personnelles et bouton de déconnexion. | Client Component |
| [`layout/Footer.tsx`](../components/layout/Footer.tsx) | Pied de page : données privées, lien vers le code source (`SOURCE_CODE_URL`), avertissement médical, liens À propos, Contact, Mentions légales, Confidentialité. | Server Component |
| [`layout/LanguageSwitcher.tsx`](../components/layout/LanguageSwitcher.tsx) | `variant="compact"` : bouton « FR » de la barre (nom « Langue : Français ») ouvrant la liste des langues ; `variant="select"` (défaut) : liste déroulante avec libellé (menu mobile, gestion du compte). Appelle `changeLanguage`, puis recharge la page. | Client Component |
| [`layout/ThemeToggle.tsx`](../components/layout/ThemeToggle.tsx) | Bouton à bascule thème clair / sombre, mémorisé par [`lib/theme`](../lib/theme/README.md). | Client Component |

Les composants de layout sont utilisés dans [`../app/[locale]/layout.tsx`](../app/[locale]/layout.tsx), qui charge aussi les polices (Inter pour le texte, Lexend pour les titres, par `next/font`) :

```tsx
<html lang={locale} className={`${inter.variable} ${lexend.variable}`}>
  <body className="flex min-h-screen flex-col">
    <Navbar />
    <main className="flex-1">{children}</main>
    <Footer />
  </body>
</html>
```

La navigation et le footer sont masqués à l'impression (`print:hidden`), notamment pour la fiche d'urgence.

## Navigation

[`Navbar.tsx`](../components/layout/Navbar.tsx) utilise `authClient.useSession()` et doit donc rester un Client Component. Toute la barre est dans un `<nav aria-label="Navigation principale">`.

- Toujours visibles : Accueil, Articles, Traitements, Associations, Annuaire (le lien de la page en cours porte `aria-current="page"`), le bouton **Urgence** (`/urgence`), la langue (`LanguageSwitcher` compact) et le thème (`ThemeToggle`).
- Connecté : bouton **Mon calendrier** et menu utilisateur (seul accès aux pages personnelles, à la gestion du compte et à la déconnexion).
- Non connecté : Connexion et S'inscrire.
- Pendant le chargement de la session, un espace réservé évite un clignotement.
- Sous 1024 px, les liens, la langue, le thème et les actions de compte passent dans un panneau ouvert par le bouton ☰ (`aria-expanded`, `aria-controls`) ; l'avatar reste visible.

## Menu utilisateur

[`UserMenu.tsx`](../components/layout/UserMenu.tsx) affiche l'image `public/utilisateur-connecte.svg`. Un clic ouvre un menu vers le calendrier, les rendez-vous médicaux, les traitements (`/mes-traitements`), les statistiques, la fiche d'urgence, les articles et la gestion du compte (`/parametres/compte`), puis le bouton **Déconnexion** ([`SignOutButton`](../features/auth/SignOutButton.tsx)), qui fait une navigation complète vers `/` pour vider l'état du navigateur.

Le menu se ferme au second clic, au clic extérieur, avec Échap (le focus revient sur le bouton), quand le focus clavier en sort ou au clic sur un lien (`useDismiss`). Le bouton porte `aria-expanded`, `aria-controls` et `aria-label`.

## Thème clair et sombre

[`ThemeToggle.tsx`](../components/layout/ThemeToggle.tsx) est un bouton à bascule : son nom reste « Thème sombre » et `aria-pressed` indique s'il est actif. Dans la barre, il n'affiche qu'une icône (lune en clair, soleil en sombre) avec `aria-label` et `title` ; avec `showLabel` (gestion du compte), le libellé est visible. Le thème change sans rechargement et tous les boutons de la page restent synchronisés.

Les composants n'utilisent que des jetons de couleur (voir « Principes »). Seules exceptions volontaires : l'icône de `ThemeToggle` (`dark:hidden`, juste avant l'hydratation) et la fiche d'urgence `EmergencyCardView`, qui reste noire sur blanc comme le document imprimé.

## Fenêtres modales

[`Dialog.tsx`](../components/ui/Dialog.tsx) encapsule le `<dialog>` natif : le parent garde l'état `open` et reçoit `onClose` ; fermeture par la croix, Échap ou un clic sur le fond ; l'élément portant `data-autofocus` reçoit le focus à l'ouverture. Utilisée par les formulaires de rendez-vous et de traitement, la lecture d'un article et le récapitulatif de consultation.

[`ConfirmDialog.tsx`](../components/ui/ConfirmDialog.tsx) s'appuie sur `Dialog` pour toutes les suppressions (crise, rendez-vous, traitement) : même texte, même ordre des boutons, même gestion de l'erreur.

## Tests

- [`Navbar.test.tsx`](../components/layout/Navbar.test.tsx) : affichage selon l'état de la session (calendrier et menu si connecté, déconnexion dans le menu).
- [`UserMenu.test.tsx`](../components/layout/UserMenu.test.tsx) : ouverture, fermeture, navigation clavier jusqu'au bouton de déconnexion et attributs ARIA.
- [`LanguageSwitcher.test.tsx`](../components/layout/LanguageSwitcher.test.tsx) : liste déroulante et variante compacte (nom, langue en cours, choix, Échap).
- [`ThemeToggle.test.tsx`](../components/layout/ThemeToggle.test.tsx) : bascule, `aria-pressed`, mémorisation, synchronisation et traduction.
- [`MonthCalendar.test.tsx`](../components/ui/MonthCalendar.test.tsx) : `dayKey`, jours du mois et des mois voisins, nom accessible, jour choisi, aujourd'hui, navigation.
- [`ConfirmDialog.test.tsx`](../components/ui/ConfirmDialog.test.tsx) : focus sur Annuler, confirmation, état en cours et erreur.
- [`e2e/theme.spec.ts`](../e2e/theme.spec.ts), [`e2e/langue.spec.ts`](../e2e/langue.spec.ts), [`e2e/menu-utilisateur.spec.ts`](../e2e/menu-utilisateur.spec.ts) : thème, langue et menu dans le navigateur.

## Langues

Les textes des composants viennent des dictionnaires de [`../lib/i18n/`](../lib/i18n/README.md) : `useI18n()` dans un Client Component (`Navbar`, `UserMenu`, `Dialog`, `ConfirmDialog`, `LanguageSwitcher`, `ThemeToggle`), `getI18n()` dans un Server Component (`Footer`). Les briques génériques de `ui/` reçoivent leurs textes en props. Sans fournisseur, `useI18n()` renvoie le français : les tests de composants n'ont rien à configurer.

## Conventions

- Utiliser l'alias `@/` pour les imports internes.
- Les composants sont des Server Components par défaut ; ajouter `"use client"` uniquement pour l'état, les effets, les événements navigateur ou les hooks client.
- Garder les composants génériques dans ce dossier, et les accès à Prisma et aux données privées côté serveur, dans les features.
- Ajouter une `aria-label` aux boutons qui n'ont pas de texte visible (`size="icon"`).
- Ne pas écrire de couleur brute (`zinc`, `blue`…) ni de classe `dark:` dans un composant : utiliser les jetons.
