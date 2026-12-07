-- Base des tests d'intégration et e2e, à côté de la base de développement (compose.dev.yaml).
-- Lancé automatiquement par l'image PostgreSQL à la première création du volume uniquement.
-- Les tests suppriment leurs propres comptes : séparer les bases évite qu'ils touchent
-- aux données fictives de développement.
CREATE DATABASE epilepsie_test OWNER epilepsie;
