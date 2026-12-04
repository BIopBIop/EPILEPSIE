# Gouvernance du dépôt

Ce document s'adresse au **propriétaire du dépôt**. Il décrit les réglages GitHub qui protègent les branches, les secrets et les données de santé. Ces réglages se font dans l'interface GitHub : ils ne sont pas versionnés dans le code et doivent être vérifiés après toute modification.

Les règles destinées aux contributeurs sont dans [`../CONTRIBUTING.md`](../CONTRIBUTING.md), le signalement des failles dans [`../SECURITY.md`](../SECURITY.md).

## Fichiers versionnés

| Fichier | Rôle |
| --- | --- |
| [`../CONTRIBUTING.md`](../CONTRIBUTING.md) | Guide de contribution : circuit des branches, installation, commandes, commits. |
| [`../SECURITY.md`](../SECURITY.md) | Signalement privé des failles. |
| [`../CODE_OF_CONDUCT.md`](../CODE_OF_CONDUCT.md) | Code de conduite. |
| [`../.github/CODEOWNERS`](../.github/CODEOWNERS) | Le propriétaire est relecteur obligatoire de tout le dépôt. |
| [`../.github/pull_request_template.md`](../.github/pull_request_template.md) | Gabarit de pull request. |
| [`../.github/ISSUE_TEMPLATE/`](../.github/ISSUE_TEMPLATE/) | Formulaires d'issues (bug, fonctionnalité) ; issues vides désactivées. |
| [`../.github/workflows/ci.yml`](../.github/workflows/ci.yml) | CI : vérifications, tests d'intégration et E2E, audit. |
| [`../.github/workflows/main-source.yml`](../.github/workflows/main-source.yml) | Refuse toute PR vers `main` qui ne vient pas de `Dev`. |

## 1. Compte du propriétaire

- [ ] Activer l'authentification à deux facteurs : **Settings du compte → Password and authentication → Two-factor authentication**. Préférer une application d'authentification ou une clé de sécurité au SMS.
- [ ] Conserver les codes de récupération hors de l'ordinateur principal.

## 2. Protection des branches `main` et `Dev`

Dans **Settings → Rules → Rulesets → New branch ruleset**, créer une règle par branche.

### Ruleset `main`

- **Enforcement status** : Active.
- **Target branches** : `main`.
- **Bypass list** : `Repository admin`, en mode **For pull requests only** (voir la remarque ci-dessous).
- Règles :
  - [ ] Restrict deletions.
  - [ ] Block force pushes.
  - [ ] Require a pull request before merging :
    - Required approvals : 1 ;
    - Dismiss stale pull request approvals when new commits are pushed ;
    - Require review from Code Owners ;
    - Require conversation resolution before merging ;
    - Allowed merge methods : **Squash** uniquement.
  - [ ] Require status checks to pass, avec **Require branches to be up to date before merging** et les checks :
    - `Verifications` ;
    - `Tests integration et e2e` ;
    - `Seule la branche Dev peut aller dans main`.

### Ruleset `Dev`

Mêmes réglages, avec la cible `Dev`, les checks `Verifications` et `Tests integration et e2e`, et les méthodes de fusion autorisées **Rebase** (PR d'issues) et **Merge** (resynchronisation `main` → `Dev` après chaque squash).

Dans **Settings → General → Pull Requests**, laisser cochées les trois méthodes (merge commit, squash, rebase) : ce sont les rulesets qui restreignent chaque branche. Ne pas cocher « Automatically delete head branches » sans vérifier qu'il n'affecte pas `Dev` lors d'une PR `Dev` → `main`.

### Remarque : validation par le propriétaire

GitHub n'autorise pas l'auteur d'une PR à l'approuver. Comme le propriétaire est le seul Code Owner :

- une PR de contributeur ne peut être fusionnée qu'après l'approbation du propriétaire ;
- pour ses propres PR, le propriétaire utilise le contournement **For pull requests only** : il passe toujours par une PR, mais peut la fusionner sans approbation tierce. Les pushs directs restent bloqués.

Ne pas ajouter de collaborateur avec le rôle `Admin` ou `Maintain` : il hériterait de ce contournement ou pourrait modifier les règles. Les contributeurs externes travaillent depuis un fork ; un collaborateur régulier reçoit au plus le rôle `Triage` (gestion des issues et étiquettes) ou `Write`.

### Remarque : PR venant d'un fork

Le job `Tests integration et e2e` est ignoré pour les PR de fork, car GitHub ne leur transmet pas les secrets. Un job ignoré satisfait le check requis : **lancer `pnpm test:integration` et `pnpm test:e2e` en local sur la branche du contributeur avant d'approuver** une PR qui touche aux Server Actions, à Prisma ou à l'authentification.

Ne jamais remplacer `pull_request` par `pull_request_target` dans les workflows : du code de fork s'exécuterait alors avec les secrets.

## 3. Secrets et données

- [ ] **Settings → Code security** : activer **Secret Protection** (secret scanning) et **Push protection**, qui bloque un push contenant un secret reconnu.
- [ ] Au même endroit, activer **Private vulnerability reporting** : c'est ce qui affiche le bouton « Report a vulnerability » utilisé par [`SECURITY.md`](../SECURITY.md).
- [ ] Activer **Dependabot alerts** et **Dependabot security updates**.
- [ ] **Settings → Secrets and variables → Actions** : le seul secret nécessaire est `DATABASE_URL_TEST`, pointant vers une base ou une branche Neon **de test**, sans donnée réelle. Aucune URL de production ni `BETTER_AUTH_SECRET` de production dans GitHub.
- [ ] Les PR de Dependabot n'ont pas accès aux secrets Actions : ajouter aussi `DATABASE_URL_TEST` dans **Secrets and variables → Dependabot**, sinon le job `Tests integration et e2e` échoue sur leurs PR.
- [ ] **Settings → Actions → General** : choisir **Require approval for all external contributors** pour les workflows des PR de fork.

Aucun contributeur n'a accès à la base de production, au projet Neon de production, au compte Resend ni à l'hébergement. Ces accès restent sur le compte du propriétaire, protégé par l'authentification à deux facteurs.

### Données de santé dans les issues et les PR

Une donnée de santé réelle publiée dans une issue, une PR, un commentaire ou une capture doit être retirée immédiatement :

1. modifier ou supprimer le commentaire, ou masquer le contenu (**Hide → Off-topic**) ;
2. pour un commit, considérer la donnée comme publique : demander la purge à GitHub Support si nécessaire ;
3. prévenir la personne concernée.

## 4. Issues et étiquettes

- Le titre d'une issue ne contient pas de numéro : GitHub numérote lui-même. Corriger les titres existants qui en contiennent (`#20 — …`, `19 — …`).
- Les étiquettes `good first issue` et `help wanted` existent par défaut sur GitHub. Les poser sur **5 à 10 issues bien décrites** : contexte, fichiers concernés, critères d'acceptation, et sans dépendance à des secrets ou à la base de production.
- `good first issue` est réservée aux tâches courtes et bien délimitées ; `help wanted` aux tâches où une aide extérieure est souhaitée, quelle que soit leur taille.

## 5. Vérifications après mise en place

| Test | Résultat attendu |
| --- | --- |
| Un compte de test forke le dépôt et suit [`CONTRIBUTING.md`](../CONTRIBUTING.md) de bout en bout, jusqu'à une PR vers `Dev`. | Installation, tests et PR réussis sans aide extérieure. Toute difficulté devient une correction du guide. |
| Ouvrir une PR d'une autre branche que `Dev` vers `main`. | Le check `Seule la branche Dev peut aller dans main` échoue et la fusion est bloquée. |
| Ouvrir une PR vers `Dev` dont le lint ou un test échoue. | Le bouton de fusion reste désactivé. |
| Pousser directement un commit sur `main` ou `Dev`. | Le push est refusé. |
| Ouvrir une nouvelle issue. | Seuls les formulaires « bug » et « fonctionnalité » sont proposés, avec le lien vers le signalement privé. |
