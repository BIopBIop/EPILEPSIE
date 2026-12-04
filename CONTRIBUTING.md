# Contribuer à Calendrier Épilepsie

Merci de votre intérêt pour le projet. Ce guide décrit tout ce qu'il faut pour proposer une première contribution, de la sélection d'une issue jusqu'à la fusion.

En participant, vous acceptez le [code de conduite](./CODE_OF_CONDUCT.md).

## Avant de commencer

L'application peut manipuler des **données de santé**. Trois règles s'appliquent à toutes les contributions :

1. **Aucune donnée de santé réelle** dans les issues, les pull requests, les captures d'écran, les commits ou les jeux de test. Utilisez des données fictives (celles du calendrier de démonstration, par exemple).
2. **Aucun secret** dans le dépôt : pas de fichier `.env`, de mot de passe, de clé d'API ni d'URL de base de données.
3. **Une faille de sécurité ne se signale jamais dans une issue publique** : suivez [`SECURITY.md`](./SECURITY.md).

Les contributeurs n'ont accès ni à la base de production ni aux secrets du projet. Vous travaillez avec votre propre base de données (voir [Installer le projet](#installer-le-projet)).

## Trouver une issue

- Les issues étiquetées [`good first issue`](https://github.com/BIopBIop/EPILEPSIE/labels/good%20first%20issue) sont adaptées à une première contribution.
- Les issues [`help wanted`](https://github.com/BIopBIop/EPILEPSIE/labels/help%20wanted) sont celles où une aide est particulièrement bienvenue.
- Commentez l'issue pour indiquer que vous la prenez, afin d'éviter que deux personnes travaillent sur la même chose.
- Pour une idée nouvelle, ouvrez d'abord une issue avec le gabarit « Proposition de fonctionnalité » et attendez un retour avant de coder.

### Titre d'une issue

Le titre décrit le besoin en une phrase, **sans numéro** : GitHub attribue lui-même le numéro de l'issue. Un numéro ajouté à la main crée des doublons dans les noms de branches et de commits.

- À faire : `Ajouter un export CSV des crises`
- À éviter : `#20 — Ajouter un export CSV des crises`

## Circuit des branches

```text
branche d'issue  ──PR──▶  Dev  ──PR (propriétaire)──▶  main
```

| Branche | Rôle | Qui peut y fusionner |
| --- | --- | --- |
| `main` | Version stable. | Le propriétaire uniquement, par PR depuis `Dev`. Toute autre source est refusée par la CI. |
| `Dev` | Intégration des contributions. | Le propriétaire, après revue, par PR. |
| Branche d'issue | Travail sur une seule issue. | Vous. |

Règles :

- **Une PR, une issue.** Une PR ne traite qu'une issue, et une issue est traitée par une seule PR.
- Les PR de contributeurs **ciblent toujours `Dev`**, jamais `main`.
- Personne ne pousse directement sur `Dev` ou `main` : tout passe par une PR, avec la CI au vert et la validation du propriétaire.

## Installer le projet

Prérequis : Node.js 22, pnpm 11, Git et une base PostgreSQL personnelle. Un projet gratuit sur [Neon](https://neon.tech/) convient, avec une deuxième branche Neon pour les tests.

1. Forkez le dépôt sur GitHub, puis clonez votre fork :

   ```bash
   git clone https://github.com/<votre-compte>/EPILEPSIE.git
   cd EPILEPSIE
   git remote add upstream https://github.com/BIopBIop/EPILEPSIE.git
   ```

2. Installez les dépendances (le client Prisma est généré automatiquement) :

   ```bash
   pnpm install
   ```

3. Copiez [`.env.example`](./.env.example) en `.env` et [`.env.test.example`](./.env.test.example) en `.env.test`, puis renseignez **vos propres** valeurs :

   | Variable | Valeur pour le développement |
   | --- | --- |
   | `DATABASE_URL` | URL avec pooler de votre base Neon. |
   | `DATABASE_URL_UNPOOLED` | URL directe de la même base. |
   | `BETTER_AUTH_SECRET` | Une valeur aléatoire : `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`. |
   | `BETTER_AUTH_URL` | `http://localhost:3000` |
   | `ENABLE_DEV_LOGIN` | `true` pour vous connecter en un clic sans email. |
   | `RESEND_API_KEY`, `EMAIL_FROM` | Facultatif. Vides, aucun email n'est envoyé. |
   | `DATABASE_URL_TEST` (`.env.test`) | Une **autre** base ou branche, réservée aux tests. |

4. Appliquez les migrations et lancez le serveur :

   ```bash
   pnpm exec prisma migrate deploy
   pnpm dev
   ```

5. Ouvrez [http://localhost:3000/connexion](http://localhost:3000/connexion) et utilisez le bouton « Connexion de développement ».

## Développer

1. Mettez `Dev` à jour et créez une branche nommée d'après l'issue, au format `<numéro>-<description-courte>` :

   ```bash
   git fetch upstream
   git switch -c 42-export-csv-des-crises upstream/Dev
   ```

   Le bouton « Create a branch » d'une issue GitHub produit ce format automatiquement.

2. Codez en suivant les [conventions du projet](./docs/CONVENTIONS.md). L'essentiel :
   - interface, commentaires et messages en français ;
   - logique métier dans `features/<feature>/`, routes dans `app/`, composants partagés dans `components/` ;
   - Server Components par défaut, `"use client"` seulement si nécessaire ;
   - toute donnée personnelle est lue et écrite côté serveur, filtrée par l'utilisateur de la session ; ne jamais faire confiance à un `userId` venu du navigateur ;
   - labels sur les champs, `aria-label` sur les boutons sans texte, pas d'information transmise par la couleur seule.

3. Ajoutez ou adaptez les tests à côté du code modifié (`*.test.ts(x)`).

4. Mettez à jour la documentation **dans la même PR** : le README de la feature, sa copie dans `docs/` et [`docs/functions.md`](./docs/functions.md) si une fonction ou un composant change.

5. Si vous modifiez [`prisma/schema.prisma`](./prisma/schema.prisma), créez une migration :

   ```bash
   pnpm exec prisma format
   pnpm exec prisma validate
   pnpm exec prisma migrate dev --name description_du_changement
   ```

## Commandes à lancer avant une PR

```bash
pnpm lint
pnpm test
pnpm build
```

Si votre `.env.test` est configuré, lancez aussi :

```bash
pnpm test:integration
pnpm exec playwright install chromium   # la première fois seulement
pnpm test:e2e
```

Ces trois commandes doivent passer. La CI les relance sur chaque PR, et une PR dont la CI échoue ne peut pas être fusionnée.

Pour une PR venant d'un fork, la CI n'exécute pas les tests d'intégration et E2E, car elle n'a pas accès à la base de test du projet. Le propriétaire les lance avant la fusion : pensez à les exécuter de votre côté.

## Convention de commits

Message en français, avec un préfixe :

| Préfixe | Usage |
| --- | --- |
| `feat:` | Nouvelle fonctionnalité. |
| `fix:` | Correction de bug. |
| `refactor:` | Réorganisation sans changement de comportement. |
| `docs:` | Documentation. |
| `style:` | Formatage ou styles. |
| `test:` | Ajout ou correction de tests uniquement. |
| `ci:` | Intégration continue et outillage. |

Le message décrit le résultat obtenu, pas le fichier touché, et ne contient pas de numéro d'issue ajouté à la main :

```text
feat: ajouter un export CSV des crises depuis le calendrier personnel
fix: filtrer les suppressions de crises par utilisateur connecté
```

À éviter : `fix: changements`, `docs: mise à jour`, `#20 — feat: …`.

## Ouvrir la pull request

1. Poussez votre branche sur votre fork et ouvrez une PR **vers `Dev`**.
2. Le gabarit de PR s'affiche : remplissez chaque section et cochez la liste de vérification.
3. Liez l'issue avec `Closes #<numéro>` dans la description, pour qu'elle soit fermée à la fusion.
4. Le titre de la PR suit la convention de commits : il devient le message du commit si la PR est fusionnée en « Squash and merge ».

## Revue et fusion

- Le propriétaire est relecteur obligatoire de toutes les PR ([`CODEOWNERS`](./.github/CODEOWNERS)).
- Répondez aux commentaires par de nouveaux commits sur la même branche, sans réécrire l'historique pendant la revue.
- Une PR est fusionnée lorsque la CI est verte, que les conversations sont résolues et que le propriétaire l'a approuvée.
- Le propriétaire fusionne les PR vers `Dev` avec **Rebase and merge** : chacun de vos commits arrive tel quel sur `Dev`. Soignez donc chaque message de commit.
- `Dev` est ensuite fusionnée dans `main` par le propriétaire avec **Squash and merge** : un seul commit sur `main` regroupe toutes les contributions. Votre issue est fermée à ce moment-là, car `main` est la branche par défaut.

## Besoin d'aide ?

Posez votre question en commentaire de l'issue concernée. Pour un problème de sécurité, suivez [`SECURITY.md`](./SECURITY.md).
