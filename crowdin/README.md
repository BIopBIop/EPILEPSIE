# Traductions avec Crowdin

Ce dossier relie les dictionnaires de l'application ([`lib/i18n/messages`](../lib/i18n/messages)) à [Crowdin](https://crowdin.com), la plateforme où les traductions sont faites et relues.

Crowdin ne lit pas les modules TypeScript : on exporte donc les dictionnaires en JSON, Crowdin traduit, et on rapatrie le JSON traduit.

```text
lib/i18n/messages/fr.ts   ──(npm run i18n:export)──▶   crowdin/messages/fr.json  ──▶  Crowdin (source)
lib/i18n/messages/en.ts   ──(npm run i18n:export)──▶   crowdin/messages/en.json  ──▶  Crowdin (traduction anglaise existante)
                                                        crowdin/messages/xx.json  ◀──  Crowdin (traductions rapatriées)
```

- `fr.json` est la **source** (le français fait référence).
- `en.json` et les futurs `xx.json` sont des **traductions**, nommées par code à deux lettres.
- Le dossier `crowdin/messages/` est **généré** : ne pas l'éditer à la main. Les textes se modifient dans `lib/i18n/messages/*.ts`.

## 1. Créer le projet Crowdin (une fois)

1. Crée un projet sur crowdin.com avec **le français comme langue source** et l'anglais (plus l'espagnol, l'allemand… si besoin) comme langues cibles.
2. Note l'**identifiant numérique** du projet (Settings → API, ou l'URL).
3. Crée un **jeton personnel** (Account Settings → API → New token) avec les droits lecture/écriture sur les projets.

## 2. Déclarer les secrets GitHub (une fois)

Dépôt → Settings → Secrets and variables → Actions → *New repository secret* :

| Secret | Valeur |
| --- | --- |
| `CROWDIN_PROJECT_ID` | l'identifiant numérique du projet |
| `CROWDIN_PERSONAL_TOKEN` | le jeton personnel |

Ces secrets ne sont jamais écrits dans le dépôt ; le workflow les lit depuis l'environnement.

## 3. La synchronisation automatique

Le workflow [`.github/workflows/crowdin-sync.yml`](../.github/workflows/crowdin-sync.yml) tourne :

- **à la demande** (onglet Actions → *Crowdin* → *Run workflow*),
- **chaque lundi** (03:17 UTC), pour récupérer les traductions de la semaine,
- **à chaque modification des textes source** poussée sur `main`.

À chaque exécution il :

1. régénère `crowdin/messages/{fr,en}.json` depuis les `.ts` ;
2. envoie le français (source) et l'anglais (traduction déjà faite) à Crowdin ;
3. télécharge les traductions à jour et ouvre une **pull request** `l10n_crowdin` avec les JSON.

## 4. En local

```bash
# Régénérer les JSON depuis les dictionnaires TypeScript
npm run i18n:export

# (optionnel) envoyer/récupérer à la main avec le CLI Crowdin
export CROWDIN_PROJECT_ID=...   CROWDIN_PERSONAL_TOKEN=...
npx @crowdin/cli upload sources
npx @crowdin/cli upload translations   # pré-remplit Crowdin avec l'anglais existant
npx @crowdin/cli download               # récupère les traductions dans crowdin/messages/
```

## Le cas des messages d'erreur

Côté application, `errors` est vide en français (`lib/i18n/messages/fr.ts`) : le message français
sert lui-même de clé, et les autres langues le traduisent (`"message français": "english message"`).
L'export reconstruit donc une source française pour Crowdin en identité (clé française → clé française),
à partir de l'union des clés de toutes les langues. Rien à faire côté rédaction.

## Après une traduction : revenir au TypeScript

La pull request `l10n_crowdin` apporte des **JSON** traduits. L'application attend des
dictionnaires **TypeScript** typés `Messages` : on les régénère avec

```bash
npm run i18n:import            # toutes les langues de crowdin/messages (sauf fr)
npm run i18n:import -- es       # seulement l'espagnol
```

Le script produit `lib/i18n/messages/<langue>.ts` à partir de `crowdin/messages/<langue>.json`,
en suivant la structure du français. Une langue traduite à 100 % est typée `Messages` ; une
langue partielle est typée `DeepPartial<Messages>` et retombe en français pour le reste.

### Ajouter une nouvelle langue

1. Dans Crowdin, ajouter la langue cible et traduire.
2. Récupérer son JSON (via le workflow ou `npx @crowdin/cli download`).
3. `npm run i18n:import -- <code>` génère `lib/i18n/messages/<code>.ts`.
4. L'**enregistrer** (le script le rappelle) :
   - [`lib/i18n/config.ts`](../lib/i18n/config.ts) : ajouter le code à `LOCALES` et ses réglages à `LOCALE_SETTINGS` ;
   - [`lib/i18n/i18n.ts`](../lib/i18n/i18n.ts) : importer le dictionnaire et l'ajouter à `DICTIONARIES`.

### À savoir pour l'anglais

`fr.ts` reste écrit et commenté à la main (c'est la source). En revanche, lancer
`npm run i18n:import -- en` **remplace** `en.ts` par un fichier généré (clés entre guillemets,
sans les commentaires actuels), l'anglais devenant alors piloté par Crowdin. Si tu préfères
garder `en.ts` à la main, n'importe que les nouvelles langues et laisse `en` de côté.
