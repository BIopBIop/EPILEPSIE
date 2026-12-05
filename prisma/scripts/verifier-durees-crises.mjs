// Vérifie le rétro-remplissage de "Seizure"."durationSeconds" (migration
// 20261207120000_add_seizure_duration_seconds) sur une base donnée.
//
// Compare, pour chaque crise, la valeur stockée à celle que calcule l'application
// (parseDurationSeconds), ainsi que la durée moyenne avant/après. N'affiche que des
// compteurs et des identifiants : aucun texte saisi ni aucune donnée médicale.
//
// À lancer d'abord sur une copie de la base (branche Neon), jamais par défaut sur la prod :
//   VERIFY_DATABASE_URL="postgresql://…" pnpm run prisma:verifier-durees
// Option --corriger (pnpm run prisma:verifier-durees -- --corriger) : écrit la valeur de l'application sur les lignes divergentes.
//
// Nécessite Node 22.18+ (import direct du fichier TypeScript, sans dépendance).

import { neon } from "@neondatabase/serverless";
import { parseDurationSeconds } from "../../features/calendar/duration.ts";

const url = process.env.VERIFY_DATABASE_URL;
if (!url) {
  console.error("VERIFY_DATABASE_URL manquante : indiquer explicitement la base à vérifier.");
  process.exit(2);
}
const fix = process.argv.includes("--corriger");

const sql = neon(url);
const rows = await sql`SELECT id, duration, "durationSeconds" FROM "Seizure"`;

const average = (values) => {
  const known = values.filter((v) => v !== null);
  return known.length ? Math.round(known.reduce((a, b) => a + b, 0) / known.length) : null;
};

const seconds = (value) => (value === null ? "aucune" : `${value} s`);

const expected = rows.map((row) => parseDurationSeconds(row.duration));
const stored = rows.map((row) => row.durationSeconds);
const mismatches = rows.filter((row, i) => row.durationSeconds !== expected[i]);

console.log(`Crises : ${rows.length}`);
console.log(`Durées lisibles (texte) : ${expected.filter((v) => v !== null).length}`);
console.log(`Durées renseignées (colonne) : ${stored.filter((v) => v !== null).length}`);
console.log(`Moyenne calculée depuis le texte : ${seconds(average(expected))}`);
console.log(`Moyenne calculée depuis la colonne : ${seconds(average(stored))}`);
console.log(`Lignes divergentes : ${mismatches.length}`);
for (const row of mismatches.slice(0, 20)) console.log(`  - ${row.id}`);

if (mismatches.length > 0 && fix) {
  for (const row of mismatches) {
    await sql`UPDATE "Seizure" SET "durationSeconds" = ${parseDurationSeconds(row.duration)} WHERE id = ${row.id}`;
  }
  console.log(`${mismatches.length} ligne(s) corrigée(s).`);
}

process.exit(mismatches.length > 0 && !fix ? 1 : 0);
