-- Crises en types structurés (issue #121), étapes 1 et 2 sur 3.
--
-- Étape 1 : nouvelles colonnes facultatives à côté des anciennes. Aucune colonne n'est
-- supprimée ; les anciennes colonnes texte deviennent facultatives car l'application ne
-- les écrit plus. L'ancien code continue de fonctionner sur ce schéma (déploiement sans coupure).
-- Étape 2 : conversion des crises existantes (instruction UPDATE ci-dessous).
-- Étape 3 (migration ultérieure) : suppression des anciennes colonnes.
-- Retour arrière : prisma/scripts/retour-arriere-crises.sql. Vérification : pnpm run prisma:verifier-crises.

-- CreateEnum
CREATE TYPE "SeizureType" AS ENUM ('ABSENCE', 'FOCAL', 'MYOCLONIC', 'TONIC_CLONIC', 'OTHER');

-- CreateEnum
CREATE TYPE "SeizureTrigger" AS ENUM ('FATIGUE', 'SLEEP_DEPRIVATION', 'STRESS', 'MISSED_MEDICATION', 'OTHER');

-- AlterTable
ALTER TABLE "Seizure" ADD COLUMN     "notes" VARCHAR(500),
ADD COLUMN     "occurredAt" TIMESTAMPTZ,
ADD COLUMN     "timeZone" VARCHAR(64),
ADD COLUMN     "triggers" "SeizureTrigger"[] DEFAULT ARRAY[]::"SeizureTrigger"[],
ADD COLUMN     "typeCode" "SeizureType",
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ALTER COLUMN "date" DROP NOT NULL,
ALTER COLUMN "time" DROP NOT NULL,
ALTER COLUMN "type" DROP NOT NULL,
ALTER COLUMN "duration" DROP NOT NULL,
ALTER COLUMN "trigger" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "Seizure_userId_occurredAt_idx" ON "Seizure"("userId", "occurredAt");

-- Conversion des crises existantes. Reproduit convertLegacySeizure (features/calendar/legacy.ts) :
--   - "date" + "time" lus comme une heure locale de Europe/Paris -> "occurredAt" ;
--     date ou heure illisible (format, date inexistante, année avant 1900) : "createdAt" ;
--   - "timeZone" = 'Europe/Paris' ;
--   - "type" (libellé) -> "typeCode" ; libellé inconnu : 'OTHER' ;
--   - "trigger" (libellé) -> "triggers" ; 'Aucun identifié' : liste vide ; libellé inconnu : {OTHER}.
-- "durationSeconds" a déjà été rempli par la migration 20261207120000_add_seizure_duration_seconds.
-- Les anciennes colonnes ne sont pas modifiées : aucune donnée n'est perdue.
-- Idempotente : seules les lignes dont une valeur structurée est encore NULL sont modifiées,
-- et une valeur déjà présente n'est jamais remplacée. Relançable telle quelle ; le script
-- pnpm run prisma:verifier-crises -- --corriger complète aussi les lignes ajoutées par l'ancien code.
-- CASE imbriqués : PostgreSQL ne garantit pas l'ordre d'évaluation d'un AND, CASE si.
UPDATE "Seizure" AS s
SET
  "occurredAt" = COALESCE(s."occurredAt", c.occurred_at),
  "timeZone"   = COALESCE(s."timeZone", 'Europe/Paris'),
  "triggers"   = CASE WHEN s."typeCode" IS NULL THEN c.triggers ELSE s."triggers" END,
  "typeCode"   = COALESCE(s."typeCode", c.type_code)
FROM (
  SELECT
    id,
    CASE
      WHEN readable THEN ("date" || ' ' || "time")::timestamp AT TIME ZONE 'Europe/Paris'
      ELSE "createdAt" AT TIME ZONE 'UTC'
    END AS occurred_at,
    (CASE "type"
      WHEN 'Absence' THEN 'ABSENCE'
      WHEN 'Crise focale' THEN 'FOCAL'
      WHEN 'Myoclonie' THEN 'MYOCLONIC'
      WHEN 'Crise tonico-clonique' THEN 'TONIC_CLONIC'
      ELSE 'OTHER'
    END)::"SeizureType" AS type_code,
    (CASE "trigger"
      WHEN 'Aucun identifié' THEN '{}'
      WHEN 'Fatigue' THEN '{FATIGUE}'
      WHEN 'Manque de sommeil' THEN '{SLEEP_DEPRIVATION}'
      WHEN 'Stress' THEN '{STRESS}'
      WHEN 'Oubli de traitement' THEN '{MISSED_MEDICATION}'
      ELSE '{OTHER}'
    END)::"SeizureTrigger"[] AS triggers
  FROM (
    SELECT
      id, "date", "time", "type", "trigger", "createdAt",
      CASE
        WHEN "date" IS NULL OR "time" IS NULL THEN false
        WHEN "date" !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' THEN false
        WHEN "time" !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' THEN false
        WHEN substr("date", 1, 4)::int < 1900 THEN false
        WHEN substr("date", 6, 2)::int NOT BETWEEN 1 AND 12 THEN false
        ELSE substr("date", 9, 2)::int BETWEEN 1 AND extract(day FROM (
          make_date(substr("date", 1, 4)::int, substr("date", 6, 2)::int, 1)
          + interval '1 month' - interval '1 day'
        ))::int
      END AS readable
    FROM "Seizure"
    WHERE "occurredAt" IS NULL OR "timeZone" IS NULL OR "typeCode" IS NULL
  ) AS legacy
) AS c
WHERE s.id = c.id;
