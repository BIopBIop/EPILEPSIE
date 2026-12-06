# Tests du projet

Le projet utilise trois niveaux de tests complementaires :

| Type | Outil | Emplacement | Objectif |
| --- | --- | --- | --- |
| Unitaires | Vitest | `features/**/*.test.*` | Verifier une fonction, un composant ou une regle metier isolee. |
| Integration | Vitest | `features/**/*.integration.test.ts` | Verifier les Server Actions avec Prisma, sur la base de test (locale ou Neon). |
| E2E | Playwright | `e2e/*.spec.ts` | Verifier un parcours reel dans le navigateur, de l'interface a la base. |

## Commandes

```bash
npm test
npm run test:integration
npm run test:e2e
```

Les tests E2E demarrent automatiquement Next.js sur le port `3100`, avec un seul worker pour eviter les conflits entre comptes et donnees.

## Base de donnees E2E

Les tests E2E utilisent `DATABASE_URL_TEST` dans `.env.test`. Cette URL doit pointer vers une base dediee aux tests et ne doit jamais etre identique a `DATABASE_URL` : en local, la base `epilepsie_test` de [`compose.dev.yaml`](../compose.dev.yaml) (`npm run db:up`, puis `npm run db:setup` pour ses migrations) ; en CI, une branche Neon de test.

Le fichier [`e2e/env.ts`](../e2e/env.ts) verifie cette separation. Le fichier [`e2e/db.ts`](../e2e/db.ts) trouve la table utilisateur, valide les emails necessaires et supprime a la fin de la suite les comptes dont l'adresse finit par `@e2e.local` et les comptes dont l'identifiant commence par `e2e_` (inscription par identifiant, voir [`e2e/inscription-identifiant.spec.ts`](../e2e/inscription-identifiant.spec.ts)). Chaque operation ferme ensuite son pool PostgreSQL. Le pool est celui du pilote Neon pour une URL `*.neon.tech` (CI) et celui de `pg` pour une base locale, choisi par `selectDatabaseDriver` ([`lib/database-driver.ts`](../lib/database-driver.ts)).

## Parcours couverts

- protection de `/calendrier` pour un visiteur non connecte ;
- inscription, email non verifie, connexion et deconnexion ;
- isolation des crises entre deux comptes ;
- ajout, modification et suppression d'une crise ;
- export PDF et periode sans donnee ;
- protection de `/rendez-vous`, ajout, modification et suppression d'un rendez-vous medical, encadre des prochains rendez-vous sur `/calendrier` ;
- protection de `/mes-traitements`, ajout d'un traitement, rappel affiche, prise effectuee, historique apres rechargement, desactivation des rappels, modification, archivage et suppression, sur ordinateur et sur mobile (Pixel 7) ;
- page publique `/statistiques-globales`, invitation au consentement sur `/calendrier`, accord avec annee de naissance, choix affiche dans `/parametres/compte`, retrait et disparition de l'invitation ;
- outils de developpement de `/statistiques-globales` : 40 utilisateurs fictifs, recalcul immediat, graphiques affiches, suppression ;
- langues ([`e2e/langue.spec.ts`](../e2e/langue.spec.ts)) : francais par defaut sans prefixe d'adresse, premiere visite d'un navigateur anglais, page 404 traduite, choix par le bouton « FR » de la barre de navigation conserve apres rechargement (cookie `langue` httpOnly), langue du compte restauree apres une nouvelle connexion sur un appareil sans cookie ;
- theme ([`e2e/theme.spec.ts`](../e2e/theme.spec.ts)) : theme clair par defaut meme avec un systeme en sombre, bascule depuis la barre de navigation sans rechargement, choix conserve apres actualisation et sur d'autres pages, aucune erreur JavaScript, theme sombre applique avant le premier affichage (pas de flash), theme conserve apres deconnexion et reconnexion depuis la gestion du compte.

Le serveur de developpement compile les scripts a la demande : un champ rempli avant l'hydratation de React serait remis a vide. Les pages de formulaire s'ouvrent donc avec `openForm(page, chemin)` ([`e2e/helpers.ts`](../e2e/helpers.ts)), qui attend la fin des chargements (`networkidle`).

En CI, le job d'integration applique d'abord les migrations sur la base de test (`prisma migrate deploy`), par l'URL directe de Neon (le secret sans `-pooler`) : les tests utilisent toujours le schema de la branche. Une migration passee par le pooler peut laisser le verrou de Prisma bloque (erreur P1002 aux executions suivantes).

Les resultats temporaires sont places dans `test-results/` et ne doivent pas etre commites.
