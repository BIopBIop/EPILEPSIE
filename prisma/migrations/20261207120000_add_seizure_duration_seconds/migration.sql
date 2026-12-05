-- Durée des crises en secondes (issue #26) : colonne facultative calculée à partir du texte
-- saisi. Le texte reste dans "duration" pour l'affichage ; aucune donnée n'est supprimée.

-- AlterTable
ALTER TABLE "Seizure" ADD COLUMN "durationSeconds" INTEGER;

-- Rétro-remplissage des crises existantes.
-- Reproduit parseDurationSeconds (features/calendar/duration.ts) :
--   - texte en minuscules, première virgule remplacée par un point ;
--   - premier nombre suivi de « min » et premier nombre suivi de « s », « sec »,
--     « seconde » ou « secondes » (fin de mot comme le \b de JavaScript) ;
--   - espaces : la même liste que \s en JavaScript ; chiffres : [0-9] comme \d ;
--   - total arrondi, laissé à NULL s'il dépasse 24 h (86 400 s) ou si rien n'est lisible.
-- Idempotent : seules les lignes encore à NULL sont mises à jour.
-- Vérification après coup : pnpm run prisma:verifier-durees (prisma/scripts/verifier-durees-crises.mjs)
UPDATE "Seizure" AS s
SET "durationSeconds" = p.total::integer
FROM (
  SELECT
    id,
    round(coalesce(minutes * 60, 0) + coalesce(seconds, 0)) AS total
  FROM (
    SELECT
      id,
      substring(
        t FROM '([0-9]+(?:\.[0-9]+)?)[\t\n\v\f\r    -     　﻿]*min'
      )::numeric AS minutes,
      substring(
        t FROM '([0-9]+(?:\.[0-9]+)?)[\t\n\v\f\r    -     　﻿]*s(?:ec|econdes?)?(?![A-Za-z0-9_])'
      )::numeric AS seconds
    FROM (
      SELECT id, regexp_replace(lower("duration"), ',', '.') AS t
      FROM "Seizure"
      WHERE "durationSeconds" IS NULL
    ) AS normalized
  ) AS matched
  WHERE minutes IS NOT NULL OR seconds IS NOT NULL
) AS p
WHERE s.id = p.id
  AND p.total <= 86400;
