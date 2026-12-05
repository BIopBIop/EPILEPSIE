-- Retour arrière de la migration 20261209120000_structure_seizures (issue #121).
--
-- À utiliser seulement pour redéployer l'ancien code (qui lit "date", "time", "type",
-- "duration" et "trigger") après le déploiement du nouveau. Procédure complète : prisma/README.md.
--
-- Recalcule les anciennes colonnes texte des crises créées ou modifiées par la nouvelle
-- application (reconnaissables à leurs anciennes colonnes vides). Les crises jamais modifiées
-- gardent leurs valeurs d'origine, intactes. Les colonnes structurées ne sont pas modifiées :
-- le script peut être relancé, et la nouvelle application redéployée ensuite.
--
-- Pertes possibles dans l'ancien format (les valeurs restent dans les colonnes structurées) :
--   - plusieurs déclencheurs : seul le premier est écrit dans "trigger" ;
--   - notes et fuseau horaire : l'ancien code ne les affiche pas.
--
-- Exécution, après vérification de la base visée :
--   pnpm exec prisma db execute --file prisma/scripts/retour-arriere-crises.sql
UPDATE "Seizure"
SET
  "date" = to_char("occurredAt" AT TIME ZONE "timeZone", 'YYYY-MM-DD'),
  "time" = to_char("occurredAt" AT TIME ZONE "timeZone", 'HH24:MI'),
  "type" = CASE "typeCode"
    WHEN 'ABSENCE' THEN 'Absence'
    WHEN 'FOCAL' THEN 'Crise focale'
    WHEN 'MYOCLONIC' THEN 'Myoclonie'
    WHEN 'TONIC_CLONIC' THEN 'Crise tonico-clonique'
    ELSE 'Autre'
  END,
  "trigger" = CASE "triggers"[1]
    WHEN 'FATIGUE' THEN 'Fatigue'
    WHEN 'SLEEP_DEPRIVATION' THEN 'Manque de sommeil'
    WHEN 'STRESS' THEN 'Stress'
    WHEN 'MISSED_MEDICATION' THEN 'Oubli de traitement'
    WHEN 'OTHER' THEN 'Autre'
    ELSE 'Aucun identifié'
  END,
  -- Même texte que formatSeconds (features/calendar/duration.ts)
  "duration" = CASE
    WHEN "durationSeconds" IS NULL THEN 'Non précisée'
    WHEN "durationSeconds" < 60 THEN "durationSeconds" || ' s'
    WHEN "durationSeconds" % 60 = 0 THEN ("durationSeconds" / 60) || ' min'
    ELSE ("durationSeconds" / 60) || ' min ' || ("durationSeconds" % 60) || ' s'
  END
WHERE "date" IS NULL
  AND "occurredAt" IS NOT NULL
  AND "timeZone" IS NOT NULL
  AND "typeCode" IS NOT NULL;
