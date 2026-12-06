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
| Affichage | [`app/globals.css`](../../app/globals.css) redéfinit la variante Tailwind `dark:` sur `[data-theme="dark"]`, et les variables `--background`, `--foreground` et `--series-*` (graphiques) changent avec le même attribut. `color-scheme` adapte aussi les contrôles natifs (listes, dates, barres de défilement). |
| Clic sur le bouton | `ThemeToggle` appelle `setTheme` : l'attribut change (toute la page bascule aussitôt), le choix est enregistré, et l'événement `theme-change` met à jour les autres boutons de la page. |
| Autre onglet ouvert | L'événement `storage` du navigateur applique le nouveau thème dans les autres onglets. |
| Impression | La variante `dark:` et les variables sombres ne s'appliquent qu'à l'écran (`@media screen`) : la fiche d'urgence et les pages imprimées restent claires. |

## Choix techniques

- **`localStorage` plutôt qu'un cookie ou une colonne du compte.** Les pages sont pré-rendues en `fr` et `en` : lire un cookie de thème côté serveur rendrait toutes les pages dynamiques. Le thème n'est pas une donnée de santé, mais il n'a pas besoin de quitter le navigateur : rien n'est envoyé au serveur et aucune migration n'est nécessaire.
- **Conséquence :** le choix est retrouvé après une actualisation, aux visites suivantes et après une déconnexion puis une reconnexion **sur le même navigateur**. Un autre appareil ou navigateur repart du thème clair. Une synchronisation par le compte (comme `user.locale` pour la langue) pourrait être ajoutée plus tard.
- **Thème clair par défaut**, même si le système est réglé en sombre : c'est la règle de l'issue #104. Avant cette issue, les classes `dark:` suivaient le réglage du système ; elles suivent maintenant le choix de l'utilisateur.
- **Script en ligne** : il est autorisé par la Content Security Policy (`script-src 'unsafe-inline'`, déjà nécessaire à Next.js, voir [`next.config.ts`](../../next.config.ts)). Il est construit à partir des constantes de `config.ts` et testé dans `theme.test.ts`.
- **Icône du bouton choisie par CSS** (`dark:hidden` / `hidden dark:block`) : elle est juste dès le premier affichage, avant l'hydratation de React. L'état `aria-pressed` vient de `useTheme`.

## Utiliser le thème

### Dans un composant : classes `dark:`

Écrire les couleurs claires, puis leur équivalent sombre avec `dark:`. Rien d'autre à faire : la variante suit le thème choisi.

```tsx
<p className="text-zinc-600 dark:text-zinc-400">{t.theme.accountHelp}</p>
<p role="alert" className="text-red-600 dark:text-red-400">{error}</p>
```

Repères utilisés dans l'application (fond de page `#0a0a0a` en sombre) :

| Clair | Sombre | Usage |
| --- | --- | --- |
| `text-zinc-600`, `text-gray-500` | `dark:text-zinc-400`, `dark:text-gray-400` | Textes secondaires et aides |
| `text-red-600` | `dark:text-red-400` | Messages d'erreur |
| `bg-white` | `dark:bg-zinc-900` | Cartes, menus, fenêtres |
| `border-zinc-200` / `300` | `dark:border-zinc-700` / `600` | Bordures |
| `<option className="text-black">` | `dark:bg-zinc-900 dark:text-zinc-100` | Options des listes déroulantes |

Les boutons pleins (`bg-blue-600 text-white`, `bg-red-700 text-white`) restent identiques dans les deux thèmes. La fiche d'urgence (`EmergencyCardView`) reste volontairement une feuille blanche à texte noir : c'est l'aperçu du document imprimé.

### Dans un Client Component : `useTheme`

Seulement si un composant doit connaître le thème en JavaScript (rare) :

```tsx
"use client";
import { useTheme } from "@/lib/theme/useTheme";

const { theme, setTheme } = useTheme(); // "light" | "dark"
```

Côté serveur et pendant l'hydratation, `theme` vaut `"light"` ; préférer les classes `dark:` pour l'affichage.

## Tests

- [`theme.test.ts`](./theme.test.ts) : valeurs admises, thème clair par défaut, script anti-flash (choix enregistré, valeur invalide, stockage refusé), `setTheme`, synchronisation entre onglets.
- [`components/layout/ThemeToggle.test.tsx`](../../components/layout/ThemeToggle.test.tsx) : bouton à bascule, `aria-pressed`, mémorisation, synchronisation de deux boutons, traduction.
- [`e2e/theme.spec.ts`](../../e2e/theme.spec.ts) : thème clair par défaut même avec un système en sombre, bascule sans rechargement, actualisation, autres pages, absence d'erreur JavaScript, absence de flash, conservation après déconnexion et reconnexion.
