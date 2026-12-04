# Politique de sécurité

Calendrier Épilepsie peut stocker des données de santé. Les failles de sécurité sont donc traitées en priorité et **ne doivent jamais être signalées publiquement**.

## Signaler une faille

N'ouvrez pas d'issue, de pull request ou de discussion publique.

Utilisez le signalement privé de GitHub :

1. Ouvrez l'onglet [**Security**](https://github.com/BIopBIop/EPILEPSIE/security) du dépôt.
2. Cliquez sur [**Report a vulnerability**](https://github.com/BIopBIop/EPILEPSIE/security/advisories/new).
3. Décrivez :
   - la partie concernée (page, route, Server Action, fichier) ;
   - les étapes pour reproduire le problème ;
   - l'impact possible (lecture des données d'un autre compte, contournement de l'authentification, injection, etc.) ;
   - une piste de correction si vous en avez une.

Le rapport n'est visible que par le propriétaire du dépôt et par vous.

## Ce qu'il ne faut pas faire

- Ne pas tester sur le site en production ni sur des comptes qui ne vous appartiennent pas : travaillez sur une installation locale avec votre propre base.
- Ne pas joindre de données de santé réelles, de captures contenant des données personnelles, de mots de passe ou de jetons.
- Ne pas exploiter la faille au-delà du nécessaire pour la démontrer.
- Ne pas divulguer la faille avant sa correction.

## Ce qui se passe ensuite

| Étape | Délai visé |
| --- | --- |
| Accusé de réception | 7 jours |
| Première évaluation (gravité, périmètre) | 14 jours |
| Correction ou plan de correction | Selon la gravité, en priorité pour toute fuite possible de données personnelles. |

Le projet est maintenu bénévolement : ces délais sont des objectifs, pas des garanties. Vous serez tenu informé de l'avancement dans le rapport privé et, si vous le souhaitez, crédité dans l'avis de sécurité publié après la correction.

## Versions concernées

Seule la dernière version de la branche `main` reçoit des correctifs de sécurité.

## Périmètre

Sont notamment concernés :

- l'accès aux données d'un autre utilisateur (crises, fiche d'urgence, export) ;
- le contournement de l'authentification, de la vérification d'email ou de la protection des pages privées ;
- l'utilisation du compte de développement en production ;
- les injections (HTML, SQL) et les contournements de la politique de sécurité du contenu ;
- la présence de secrets dans le dépôt ou dans l'image Docker.

Une vulnérabilité dans une dépendance déjà signalée publiquement peut être remontée par une issue normale, sans détail d'exploitation.
