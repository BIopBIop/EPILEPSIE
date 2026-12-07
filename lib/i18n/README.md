# Dossier `lib/i18n` — langues de l'application

Ce dossier rend l'application multilingue. Le **français** est la langue par défaut et la langue de secours ; l'**anglais** est entièrement disponible. L'architecture permet d'ajouter d'autres langues (espagnol, allemand, italien, portugais…) sans toucher aux composants.

## Arborescence

```text
lib/i18n/
├─ README.md
├─ config.ts          # Langues prises en charge, cookie, détection (sans import)
├─ config.test.ts
├─ i18n.ts            # createI18n : textes, paramètres, pluriels, nombres, listes, erreurs
├─ i18n.test.ts       # Dont la vérification que l'anglais traduit tout le français
├─ server.ts          # getI18n / getLocale (pages), getRequestLocale (actions)
├─ I18nProvider.tsx   # I18nProvider / useI18n (Client Components)
├─ dates.ts           # Mois, jours et dates selon la langue (Intl)
├─ dates.test.ts
├─ rich.tsx           # rich : phrase traduite contenant des éléments React
├─ rich.test.tsx
└─ messages/
   ├─ fr.ts           # Dictionnaire de référence (et type Messages)
   └─ en.ts           # Dictionnaire anglais, typé Messages
```

## Comment la langue d'une page est choisie

1. Le [`proxy.ts`](../../proxy.ts) reçoit chaque adresse de page (`/calendrier`).
2. Il choisit la langue avec `resolveLocale` : le cookie `langue` s'il existe, sinon la langue du navigateur (en-tête `Accept-Language`), sinon le français.
3. Il **réécrit** l'adresse vers `/{langue}/calendrier`, servie par `app/[locale]/calendrier/page.tsx`. L'adresse visible ne change pas : il n'y a pas de `/en/…` dans les liens.
4. Le layout racine [`app/[locale]/layout.tsx`](../../app/[locale]/layout.tsx) pose `<html lang>` et donne la langue aux Client Components par `I18nProvider`.

`generateStaticParams` prérend chaque page publique en `fr` et en `en` : la langue ne rend pas les pages dynamiques.

Le proxy ne pose **aucun cookie**. Le cookie `langue` (un an, `httpOnly`, `SameSite=Lax`) n'existe que si l'utilisateur choisit une langue, ou s'il se connecte avec une langue enregistrée dans son compte. Il ne contient que le code de langue.

## Préférence enregistrée dans le compte

| Étape | Ce qui se passe |
| --- | --- |
| Choix dans la barre de navigation (bouton « FR »), le menu mobile ou la gestion du compte | `LanguageSwitcher` appelle l'action `changeLanguage` ([`features/account/actions.ts`](../../features/account/actions.ts)) : cookie `langue`, plus la colonne `user.locale` si une session existe, puis rechargement de la page. |
| Connexion sur un autre appareil | Le hook `after` de Better Auth ([`features/auth/auth.ts`](../../features/auth/auth.ts)) pose le cookie avec `user.locale` : la langue du compte l'emporte sur celle du navigateur. |
| Emails (vérification, mot de passe oublié) | `localizedEmail` ([`features/auth/email-i18n.ts`](../../features/auth/email-i18n.ts)) écrit dans `user.locale`, sinon dans la langue de la requête. |

`user.locale` est déclaré `input: false` dans Better Auth : ni l'inscription ni `updateUser` ne l'acceptent du navigateur. Seule `changeLanguage` l'écrit, pour le compte de la session.

## Utiliser les textes

### Server Component ou `generateMetadata`

```tsx
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.appointments.title };
}

export default async function Page() {
  const { t, format } = await getI18n();
  return <h1>{format(t.nav.hello, { name: "Camille" })}</h1>;
}
```

### Client Component

```tsx
"use client";
import { useI18n } from "@/lib/i18n/I18nProvider";

export default function Bouton() {
  const { t, plural } = useI18n();
  return <button>{plural(t.calendar.seizureCount, 3)}</button>;
}
```

Sans `I18nProvider` (tests de composants), `useI18n` renvoie le français.

### Server Action ou route API

`next/root-params` n'y est pas disponible : `getRequestLocale()` applique la même règle que le proxy (cookie, puis `Accept-Language`).

### Module métier sans React

Les fonctions d'affichage (PDF, récapitulatif de consultation, statistiques, traitements…) reçoivent un paramètre `i18n` ou des libellés, avec le français par défaut :

```ts
exportSeizuresPdf({ seizures, userName, periodLabel, i18n });
```

## Outils de `createI18n(locale)`

| Outil | Exemple | Résultat (en) |
| --- | --- | --- |
| `t` | `t.nav.home` | `Home` |
| `format(texte, params)` | `format("Hello {name}", { name: "Léa" })` | `Hello Léa` |
| `plural(formes, n)` | `plural({ one: "{count} seizure", other: "{count} seizures" }, 2)` | `2 seizures` |
| `number(n, options?)` | `number(12.5)` | `12.5` (fr : `12,5`) |
| `list(items)` | `list(["a", "b", "c"])` | `a, b and c` (fr : `a, b et c`) |
| `error(message)` | `error("Ta session a expiré. Reconnecte-toi pour continuer.")` | `Your session has expired. Sign in again to continue.` |
| `intlLocale` | `"en-GB"` | Pour `Intl.DateTimeFormat` et `lib/i18n/dates.ts` |

Pour insérer un élément React (gras, lien) dans une phrase traduite, sans la découper en morceaux, utiliser `rich` ([`rich.tsx`](./rich.tsx)) : chaque `{nom}` reçoit un nœud, et chaque langue place les éléments où sa grammaire le demande.

```tsx
import { rich } from "@/lib/i18n/rich";

// fr : "… Appelle le {samu} (ou le {eu}) si la crise dure plus de 5 minutes…"
<p>{rich(t.home.emergencyText, { samu: <strong>15</strong>, eu: <strong>112</strong> })}</p>
```

Les pluriels suivent `Intl.PluralRules` : en français, 0 et 1 sont au singulier (« 0 crise ») ; en anglais, seul 1 l'est (« 0 seizures »). Une forme `zero` facultative remplace le texte pour 0.

## Dates, heures et nombres

Le stockage ne change pas : dates `AAAA-MM-JJ`, heures `HH:MM`, instants UTC, nombres normalisés (`"12.5"`). Seul l'affichage dépend de la langue, par `Intl` :

- [`dates.ts`](./dates.ts) donne les noms de mois et de jours (`monthNames`, `weekdayNamesLong`, `weekdayNamesShort`, et `weekdayNamesNarrow` pour les initiales « L M M J V S D » du calendrier sur téléphone) et formate une date `AAAA-MM-JJ` en UTC (aucun décalage d'un jour).
- L'anglais utilise `en-GB` : jour avant le mois (`24/11/2026`) et horloge sur 24 h, pour éviter toute ambiguïté sur la date d'une crise.
- Une nouvelle langue n'a aucun nom de mois ou de jour à traduire.

## Messages d'erreur

Les schémas Zod, services et actions produisent toujours leurs messages **en français** : ce sont les mêmes pour le serveur et les tests. La section `errors` des dictionnaires associe chaque message français à sa traduction ; les composants affichent `error(message)`.

- Correspondance exacte d'abord : `"Mot de passe incorrect."`.
- Puis modèles à paramètres : la clé `"{field} : {max} caractères au maximum."` reconnaît `"Consignes : 500 caractères au maximum."`, et chaque paramètre (ici le nom du champ) est traduit à son tour s'il figure dans `errors`.
- Sans traduction, le message français est affiché.

Quand un nouveau message d'erreur est ajouté en français, ajouter sa traduction dans `errors` de chaque autre langue.

## Ce qui n'est pas traduit

| Contenu | Raison | Affichage dans une autre langue |
| --- | --- | --- |
| Descriptions des associations, de l'annuaire et fiches traitements | Contenus rédigés et vérifiés en français ; les fiches traitements attendent une relecture médicale, qu'une traduction devrait aussi recevoir. | Texte français marqué `lang="fr"` et avertissement `information.frenchOnly`. |
| Articles (Épilepsie-France, FFRE) | Repris des sites sources. | Texte français marqué `lang="fr"`. |
| Politique de confidentialité, mentions légales | Textes juridiques : la version française fait foi. | Texte français et avertissement `legal.frenchOnly`. |
| Noms de substances des statistiques globales | Dénominations communes, identiques ou presque. | Inchangés. |
| Données saisies par l'utilisateur (notes, type de rendez-vous, unité de dose) | Données enregistrées. | Les valeurs de listes fermées enregistrées en français (« Neurologue », « comprimé(s) ») sont traduites à l'affichage ; le texte libre reste tel quel. |

## Ajouter une langue

Exemple : l'espagnol (`es`).

1. **Déclarer la langue** dans [`config.ts`](./config.ts) :

   ```ts
   export const LOCALES = ["fr", "en", "es"] as const;

   export const LOCALE_SETTINGS = {
     fr: { nativeName: "Français", intl: "fr-FR" },
     en: { nativeName: "English", intl: "en-GB" },
     es: { nativeName: "Español", intl: "es-ES" },
   };
   ```

2. **Créer le dictionnaire** `messages/es.ts`. Deux possibilités :

   - complet, typé `Messages` comme `en.ts` : le compilateur signale chaque clé manquante ;
   - partiel, typé `DeepPartial<Messages>` (importé de `../i18n`) : chaque texte absent s'affiche en français. Pratique pour publier une traduction en cours.

   ```ts
   import type { Messages } from "@/lib/i18n/messages/fr";

   export const es: Messages = {
     site: { name: "Calendario Epilepsia", description: "…" },
     // … mêmes clés que fr.ts
     errors: {
       "Mot de passe incorrect.": "Contraseña incorrecta.",
     },
   };
   ```

   Garder les paramètres `{name}` identiques au français et fournir les formes de pluriel `one` et `other`.

3. **Enregistrer le dictionnaire** dans `DICTIONARIES` de [`i18n.ts`](./i18n.ts) :

   ```ts
   const DICTIONARIES: Record<Locale, DeepPartial<Messages>> = { fr, en, es };
   ```

4. **Étendre les tests** de [`i18n.test.ts`](./i18n.test.ts) : dupliquer le bloc « dictionnaire anglais » pour la nouvelle langue (traduction de chaque texte, mêmes paramètres). Pour un dictionnaire partiel, ne garder que le test des paramètres.

5. **Vérifier** : `npm run lint`, `npm test`, `npm run build` (la nouvelle langue apparaît dans les pages prérendues `/es/…`) et `npm run test:e2e`.

Rien d'autre à modifier : le proxy, la détection du navigateur, le sélecteur de langue, la colonne `user.locale` (`VARCHAR(8)`) et les dates acceptent la nouvelle langue automatiquement.

## Ajouter ou modifier un texte

1. Ajouter la clé dans [`messages/fr.ts`](./messages/fr.ts), dans la section de la feature concernée.
2. Ajouter la traduction dans [`messages/en.ts`](./messages/en.ts) : sans elle, `tsc` échoue.
3. L'utiliser avec `t.section.cle` (et `format` ou `plural` si besoin). Ne jamais écrire de texte d'interface directement dans un composant.

Garde-fous :

- `npm run lint` refuse un texte écrit en dur dans le JSX (règle `react/jsx-no-literals` de [`eslint.config.mjs`](../../eslint.config.mjs)). Seuls quelques symboles sans langue sont autorisés (`✓`, `←`, `→`, `·`…) ; les tests et les deux pages légales en sont exclus. La règle ne voit pas les chaînes dans les attributs (`aria-label="…"`) ni dans les expressions `{"…"}` : les relire à la main.
- `tsc` refuse une clé de `fr.ts` absente de `en.ts`.
- `npm test` vérifie que chaque texte français a sa traduction anglaise avec les mêmes paramètres.
