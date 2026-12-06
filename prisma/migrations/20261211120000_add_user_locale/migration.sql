-- Langue choisie par l'utilisateur (issue #107).
-- Migration additive : colonne facultative, null pour tous les comptes existants
-- (la langue du navigateur s'applique tant que l'utilisateur n'a rien choisi).
-- AlterTable
ALTER TABLE "user" ADD COLUMN     "locale" VARCHAR(8);
