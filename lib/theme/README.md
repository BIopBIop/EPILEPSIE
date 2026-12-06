# Dossier `lib/theme` — thème clair et thème sombre

Ce dossier gère le thème de l'interface (issue #104). Le **thème clair** est appliqué par défaut ; l'utilisateur peut choisir le **thème sombre** avec le bouton de la barre de navigation ou dans la gestion du compte. Le choix s'applique immédiatement, sans rechargement, et il est mémorisé dans le navigateur.

Toute la gestion du thème est ici : aucun composant ne lit ni n'écrit lui-même l'attribut `data-theme` ou le `localStorage`.

## Arborescence

```text
lib/theme/
├─ README.md
├─ config.ts       # Thèmes, valeur par défaut, clé de stockage, script anti-flash (sans import)
├─ theme.ts        # Lecture, application, enregistrement et abonnement (navigateur)
├─ theme.test.ts   # Dont l'exécution réelle du script anti-flash
└─ useTheme.ts     # Hook des Client Components : { theme, setTheme }
```

Le bouton est [`components/layout/ThemeToggle.tsx`](../../components/layout/ThemeToggle.tsx).

## Fonctionnement

| Étape | Ce qui se passe |
| --- | --- |
| Chargement d'une page | Le layout racine [`app/[locale]/layout.tsx`](../../app/[locale]/layout.tsx) place `THEME_INIT_SCRIPT` dans `<head>`. Ce script s'exécute avant l'affichage du `<body>` : il lit la clé `theme` du `localStorage` et pose `data-theme="light"` ou `data-theme="dark"` sur `<html>`. Il n'y a donc pas de flash du thème clair quand le sombre est choisi. |
| Affichage | [`app/globals.css`](../../app/globals.css) définit les **jetons de couleur** (`--canvas`, `--surface`, `--ink`, `--brand`…) une fois pour le clair (`:root`) et une fois pour le sombre (`:root[data-theme="dark"]`). Tailwind les expose en classes (`bg-surface`, `text-ink-muted`…) : changer l'attribut change toutes les couleurs. La variante `dark:` suit aussi `[data-theme="dark"]`. `color-scheme` adapte les contrôles natifs (listes, dates, barres de défilement). |
| Clic sur le bouton | `ThemeToggle` appelle `setTheme` : l'attribut change (toute la page bascule aussitôt), le choix est enregistré, et l'événement `theme-change` met à jour les autres boutons de la page. |
| Autre onglet ouvert | L'événement `storage` du navigateur applique le nouveau thème dans les autres onglets. |
| Impression | Les jetons sombres et la variante `dark:` ne s'appliquent qu'à l'écran (`@media screen`) : la fiche d'urgence et les pages imprimées restent claires. |

## Choix techniques

- **`localStorage` plutôt qu'un cookie ou une colonne du compte.** Les pages sont pré-rendues en `fr` et `en` : lire un cookie de thème côté serveur rendrait toutes les pages dynamiques. Le thème n'est pas une donnée de santé, mais il n'a pas besoin de quitter le navigateur : rien n'est envoyé au serveur et aucune migration n'est nécessaire.
- **Conséquence :** le choix est retrouvé après une actualisation, aux visites suivantes et après une déconnexion puis une reconnexion **sur le même navigateur**. Un autre appareil ou navigateur repart du thème clair. Une synchronisation par le compte (comme `user.locale` pour la langue) pourrait être ajoutée plus tard.
- **Thème clair par défaut**, même si le système est réglé en sombre : c'est la règle de l'issue #104. Avant cette issue, les classes `dark:` suivaient le réglage du système ; elles suivent maintenant le choix de l'utilisateur.
- **Script en ligne** : il est autorisé par la Content Security Policy (`script-src 'unsafe-inline'`, déjà nécessaire à Next.js, voir [`next.config.ts`](../../next.config.ts)). Il est construit à partir des constantes de `config.ts` et testé dans `theme.test.ts`.
- **Icône du bouton choisie par CSS** (`dark:hidden` / `hidden dark:block`) : elle est juste dès le premier affichage, avant l'hydratation de React. L'état `aria-pressed` vient de `useTheme`.

## Utiliser le thème

### Dans un composant : jetons de couleur (système de design, issue #85)

Un composant n'écrit **ni couleur brute** (`zinc`, `blue`…) **ni classe `dark:`** : il utilise les jetons sémantiques, dont la valeur claire et sombre est définie dans [`app/globals.css`](../../app/globals.css). Le plus souvent, il n'utilise même pas les jetons directement mais les briques de [`components/ui`](../../components/README.md) (`Button`, `Card`, `Field`…).

```tsx
<p className="text-sm text-ink-muted">{t.theme.accountHelp}</p>
<div className="rounded-2xl border border-line bg-surface p-5">…</div>
```

| Classe Tailwind | Jeton CSS | Usage |
| --- | --- | --- |
| `bg-canvas`, `bg-canvas-subtle` | `--canvas`, `--canvas-subtle` | Fond de page ; bandeau d'accueil, pied de page, écrans de connexion |
| `bg-surface`, `bg-surface-muted`, `bg-surface-sunken` | `--surface…` | Cartes, menus, fenêtres ; encadrés et lignes de liste ; pistes de barres |
| `text-ink`, `text-ink-muted`, `text-ink-subtle` | `--ink…` | Texte principal ; secondaire et aides ; mentions discrètes |
| `border-line`, `border-line-strong` | `--line…` | Bordures de cartes ; bordures de champs |
| `bg-brand`, `hover:bg-brand-hover`, `text-brand-ink` | `--brand…` | Boutons principaux (violet) et leur texte |
| `text-brand-text`, `bg-brand-soft`, `border-brand-line` | `--brand-text…` | Liens et accents ; fonds légers (jour choisi, onglet actif) ; contours |
| `bg-danger`, `text-danger-text`, `bg-danger-soft`, `border-danger-line` | `--danger…` | Urgence, suppression, erreurs |
| `text-success-text`, `bg-success-soft` | `--success…` | Confirmation, prise effectuée |
| `text-warning-text`, `bg-warning-soft`, `border-warning-line` | `--warning…` | Avertissements, rappels, outils de développement |
| `bg-tone-orange-soft`, `text-tone-orange-ink` (et `green`, `red`) | `--tone-…` | Pastilles d'icônes (`IconTile`) |
| `var(--seizure-…)` | `--seizure-tonic-clonic`, `--seizure-absence`, `--seizure-focal`, `--seizure-myoclonic`, `--seizure-other` | Points des types de crise dans le calendrier ([`features/calendar/colors.ts`](../../features/calendar/colors.ts)) |
| `var(--series-1…8)`, `var(--series-grouped)` | `--series-…` | Séries des graphiques des statistiques globales |
| `shadow-raised` | `--raised-shadow` | Ombre des cartes mises en avant |
| `font-display`, `font-sans` | `--font-lexend`, `--font-inter` | Titres (Lexend) et texte (Inter), chargés par `next/font` |

Fond de page : `#ffffff` en clair, `#13121b` en sombre.

Pour ajouter une couleur : déclarer la variable dans `:root` **et** dans `:root[data-theme="dark"]`, l'exposer dans le bloc `@theme inline`, puis la documenter ici. Exceptions volontaires : l'icône de `ThemeToggle` (`dark:hidden`, correcte avant l'hydratation), la fiche d'urgence `EmergencyCardView` (feuille blanche à texte noir, aperçu du document imprimé) et les liserés de couleur des types de rendez-vous (`features/appointments/options.ts`), toujours accompagnés d'un libellé.

### Dans un Client Component : `useTheme`

Seulement si un composant doit connaître le thème en JavaScript (rare) :

```tsx
"use client";
import { useTheme } from "@/lib/theme/useTheme";

const { theme, setTheme } = useTheme(); // "light" | "dark"
```

Côté serveur et pendant l'hydratation, `theme` vaut `"light"` ; préférer les jetons de couleur pour l'affichage.

## Tests

- [`theme.test.ts`](./theme.test.ts) : valeurs admises, thème clair par défaut, script anti-flash (choix enregistré, valeur invalide, stockage refusé), `setTheme`, synchronisation entre onglets.
- [`components/layout/ThemeToggle.test.tsx`](../../components/layout/ThemeToggle.test.tsx) : bouton à bascule, `aria-pressed`, mémorisation, synchronisation de deux boutons, traduction.
- [`e2e/theme.spec.ts`](../../e2e/theme.spec.ts) : thème clair par défaut même avec un système en sombre, bascule sans rechargement, actualisation, autres pages, absence d'erreur JavaScript, absence de flash, conservation après déconnexion et reconnexion.
