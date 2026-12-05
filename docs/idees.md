# Idées de fonctionnalités

Pistes d'évolution récupérées de l'ancien fichier `idées.txt`. Ce n'est pas une feuille de route validée : chaque idée retenue doit devenir une issue GitHub avant d'être développée. Ne jamais illustrer une idée avec une donnée de santé réelle.

## Déjà réalisé

| Idée | Où |
| --- | --- |
| Tableau de bord de statistiques : crises par mois, types fréquents, durée moyenne, déclencheurs, jours depuis la dernière crise | Page `/statistiques`, voir [`stats.md`](./stats.md) |
| Fiche d'urgence personnelle : contact, gestes à faire et à éviter, médicaments, bouton « Urgence » | Voir [`emergency.md`](./emergency.md) |
| Rendez-vous médicaux, historique des consultations et questionnaire avant consultation (récapitulatif modifiable) | Page `/rendez-vous`, voir [`appointments.md`](./appointments.md) |

## Pistes à étudier

### Suivi du traitement

- Médicaments, dosage et horaires.
- Prises et oublis.
- Effets secondaires.
- Rappels personnalisés de prise.

### Journal quotidien

- Sommeil, humeur, stress, fatigue et symptômes.
- Notification après une crise pour rappeler de compléter les informations.

### Coffre-fort de documents médicaux

Ordonnances, comptes-rendus, résultats d'IRM ou d'EEG, courriers et documents administratifs.

- Pour chaque document : titre, catégorie, date, description facultative, aperçu PDF ou image, téléchargement, suppression, recherche et filtres.
- MVP envisagé : page `/documents`, import, liste, prévisualisation, téléchargement, suppression sécurisée et catégories.
- Contraintes techniques : fichiers dans un stockage privé (type Neon Object Storage), seules les métadonnées en PostgreSQL via Prisma, accès vérifié par la session côté serveur, liens de téléchargement temporaires, types limités (PDF, JPG, PNG) et taille plafonnée, aucun document public.

### Partage et accompagnement

- Espace médecin : partage temporaire d'un rapport ou d'un lien sécurisé.
- Mode proche aidant : accès en lecture à certaines informations, avec permissions limitées.

### Suites des rendez-vous médicaux

- Envoi des rappels de rendez-vous (24 h, 48 h, 7 jours) : tâche planifiée, anti-doublon, fuseau de l'utilisateur, aucun contenu médical sur un écran verrouillé.
- Documents associés à un rendez-vous, à rapprocher du coffre-fort de documents ci-dessus.

### Données

- Export CSV en complément du PDF.
- Import depuis un fichier ou une ancienne application.

### Accessibilité

- Mode sombre et gros boutons pour une utilisation simple pendant une situation stressante.

## Avant de développer une idée

Les pistes qui stockent ou partagent de nouvelles données de santé (documents, traitements, accès d'un proche ou d'un médecin) demandent d'abord une étude RGPD, de l'hébergement HDS, de la rétention et de la suppression de compte.
