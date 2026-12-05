// Vérifie la conversion des crises vers les types structurés (migration
// 20261209120000_structure_seizures) et celle des durées (migration
// 20261207120000_add_seizure_duration_seconds) sur une base donnée.
//
// Pour chaque crise qui a encore ses anciennes colonnes texte (crise non modifiée par
// l'application depuis la migration), compare les valeurs structurées stockées à celles que
// calcule l'application (convertLegacySeizure, parseDurationSeconds), puis affiche des
// compteurs avant/après et les cas non convertis tels quels. N'affiche que des compteurs
// et des identifiants : aucun texte saisi ni aucune donnée médicale.
//
// À lancer d'abord sur une copie de la base (branche Neon), jamais par défaut sur la prod :
//   VERIFY_DATABASE_URL="postgresql://…" pnpm run prisma:verifier-crises
// Option --corriger (pnpm run prisma:verifier-crises -- --corriger) : écrit la valeur de
// l'application sur les lignes divergentes ou pas encore converties (par exemple une crise
// ajoutée par l'ancien code entre `prisma migrate deploy` et le déploiement du nouveau code).
// Seules les lignes qui ont encore leurs anciennes colonnes sont concernées : une crise
// modifiée par la nouvelle application n'est jamais touchée.
//
// Nécessite Node 22.18+ (import direct des fichiers TypeScript, sans dépendance).

import { neon } from "@neondatabase/serverless";
import { convertLegacySeizure } from "../../features/calendar/legacy.ts";
import { parseDurationSeconds } from "../../features/calendar/duration.ts";
import { isValidDateKey } from "../../features/calendar/validate-date.ts";
import { zonedDateTimeToInstant } from "../../lib/time-zone.ts";

const url = process.env.VERIFY_DATABASE_URL;
if (!url) {
  console.error("VERIFY_DATABASE_URL manquante : indiquer explicitement la base à vérifier.");
  process.exit(2);
}
const fix = process.argv.includes("--corriger");
const tools = { isValidDate: isValidDateKey, toInstant: zonedDateTimeToInstant };

const sql = neon(url);

// createdAt est un TIMESTAMP sans fuseau qui contient l'heure UTC : converti explicitement,
// sinon le pilote le lirait dans le fuseau de la machine. Les énumérations sont lues en texte.
const rows = await sql`
  SELECT id, "date", "time", "type", "trigger", "duration",
         "createdAt" AT TIME ZONE 'UTC' AS "createdAt",
         "occurredAt", "timeZone", "typeCode"::text AS "typeCode",
         "triggers"::text[] AS "triggers", "durationSeconds"
  FROM "Seizure"`;

// Une crise modifiée par la nouvelle application a ses anciennes colonnes remises à null
const legacy = rows.filter((r) => r.date !== null || r.time !== null || r.type !== null || r.trigger !== null);
const modified = rows.length - legacy.length;

const sameTriggers = (a, b) => a.length === b.length && a.every((t, i) => t === b[i]);

const counts = { dateFallback: 0, unknownType: 0, unknownTrigger: 0, unreadableDuration: 0, notConverted: 0 };
const typesBefore = new Map();
const typesAfter = new Map();
const add = (map, key) => map.set(key, (map.get(key) ?? 0) + 1);
const divergent = [];

for (const row of legacy) {
  const expected = convertLegacySeizure(row, tools);
  const seconds = row.duration === null ? row.durationSeconds : parseDurationSeconds(row.duration);

  if (expected.issues.dateFallback) counts.dateFallback++;
  if (expected.issues.unknownType) counts.unknownType++;
  if (expected.issues.unknownTrigger) counts.unknownTrigger++;
  if (seconds === null && row.duration !== null && row.duration !== "Non précisée") counts.unreadableDuration++;
  if (row.occurredAt === null || row.typeCode === null || row.timeZone === null) counts.notConverted++;

  add(typesBefore, row.type);
  add(typesAfter, row.typeCode);

  const ok =
    row.occurredAt !== null &&
    row.occurredAt.getTime() === expected.occurredAt.getTime() &&
    row.timeZone === expected.timeZone &&
    row.typeCode === expected.type &&
    sameTriggers(row.triggers ?? [], expected.triggers) &&
    row.durationSeconds === seconds;
  if (!ok) divergent.push({ id: row.id, expected, seconds });
}

const list = (map) =>
  [...map.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([key, n]) => `${key ?? "(vide)"} : ${n}`)
    .join(", ") || "aucune";

console.log(`Crises : ${rows.length}`);
console.log(`  avec leurs anciennes colonnes (vérifiées) : ${legacy.length}`);
console.log(`  créées ou modifiées par la nouvelle application : ${modified}`);
console.log(`Types avant (libellés) : ${list(typesBefore)}`);
console.log(`Types après (codes) : ${list(typesAfter)}`);
console.log("Cas non convertis tels quels (règle appliquée) :");
console.log(`  date ou heure illisible (date d'enregistrement utilisée) : ${counts.dateFallback}`);
console.log(`  type inconnu (OTHER) : ${counts.unknownType}`);
console.log(`  déclencheur inconnu (OTHER) : ${counts.unknownTrigger}`);
console.log(`  durée illisible (non précisée) : ${counts.unreadableDuration}`);
console.log(`Lignes pas encore converties : ${counts.notConverted}`);
console.log(`Lignes divergentes ou non converties : ${divergent.length}`);
for (const { id } of divergent.slice(0, 20)) console.log(`  - ${id}`);

if (divergent.length > 0 && fix) {
  for (const { id, expected, seconds } of divergent) {
    await sql`
      UPDATE "Seizure" SET
        "occurredAt" = ${expected.occurredAt.toISOString()}::timestamptz,
        "timeZone" = ${expected.timeZone},
        "typeCode" = ${expected.type}::"SeizureType",
        "triggers" = ${expected.triggers}::text[]::"SeizureTrigger"[],
        "durationSeconds" = ${seconds}
      WHERE id = ${id}
        -- Pas modifiée par la nouvelle application entre la lecture et l'écriture
        AND ("date" IS NOT NULL OR "time" IS NOT NULL OR "type" IS NOT NULL OR "trigger" IS NOT NULL)`;
  }
  console.log(`${divergent.length} ligne(s) corrigée(s).`);
}

// exitCode plutôt que process.exit() : laisse les connexions se fermer (sinon Node peut
// s'arrêter brutalement sous Windows après de nombreuses requêtes)
process.exitCode = divergent.length > 0 && !fix ? 1 : 0;
