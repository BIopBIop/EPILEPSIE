import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { fakeSeizures } from "@/features/calendar/demo-data";
import { parseDurationSeconds } from "@/features/calendar/duration";
import { computeStats } from "@/features/stats/stats";

// Rejoue le rétro-remplissage SQL de la migration sur un jeu de données réaliste
// (crises de démonstration + saisies libres variées) et vérifie qu'il donne exactement
// les valeurs de l'application et la même durée moyenne qu'avant la migration.

const USER_ID = "test-user-duration-backfill";

const MIGRATION = readFileSync(
  "prisma/migrations/20261207120000_add_seizure_duration_seconds/migration.sql",
  "utf8",
);
// Seule l'instruction UPDATE est rejouée : la colonne existe déjà sur la base de test
const BACKFILL = MIGRATION.slice(MIGRATION.indexOf('UPDATE "Seizure"'));

const FREE_TEXT_DURATIONS = [
  "30s",
  "1,5 min",
  "2 MIN",
  "45 secondes",
  "10 sec",
  "1min30",
  "environ 3 min",
  "5 s puis 2 min",
  "30 s",
  "1.5.3 min",
  "30 secs",
  "quelques secondes",
  "longue",
  "Non précisée",
  "1440 min",
  "1440 min 1 s",
  `${"9".repeat(46)} min`,
];

async function cleanUp() {
  await prisma.user.deleteMany({ where: { id: USER_ID } });
}

beforeAll(async () => {
  await cleanUp();
  await prisma.user.create({
    data: { id: USER_ID, name: USER_ID, email: `${USER_ID}@test.local`, emailVerified: true },
  });
  const durations = [...fakeSeizures.map((s) => s.duration), ...FREE_TEXT_DURATIONS];
  // Lignes telles qu'avant la migration : durationSeconds vide
  await prisma.seizure.createMany({
    data: durations.map((duration, i) => ({
      userId: USER_ID,
      date: `2026-10-${String((i % 28) + 1).padStart(2, "0")}`,
      time: "08:00",
      type: "Absence",
      trigger: "Fatigue",
      duration,
      durationSeconds: null,
    })),
  });
});

afterAll(cleanUp);

describe("rétro-remplissage de durationSeconds", () => {
  it("donne pour chaque crise la valeur calculée par l'application", async () => {
    const before = await prisma.seizure.findMany({
      where: { userId: USER_ID },
      select: { date: true, time: true, type: true, duration: true, trigger: true },
    });
    // Moyenne historique : lecture du texte, sans la colonne
    const averageBefore = computeStats(before).averageDurationSeconds;

    await prisma.$executeRawUnsafe(BACKFILL);

    const after = await prisma.seizure.findMany({
      where: { userId: USER_ID },
      select: { date: true, time: true, type: true, duration: true, durationSeconds: true, trigger: true },
    });
    for (const row of after) {
      expect({ duration: row.duration, seconds: row.durationSeconds }).toEqual({
        duration: row.duration,
        seconds: parseDurationSeconds(row.duration),
      });
    }

    const statsAfter = computeStats(after);
    expect(statsAfter.averageDurationSeconds).toBe(averageBefore);
    expect(statsAfter.durationsUsed).toBe(computeStats(before).durationsUsed);
  });

  it("est idempotent", async () => {
    const snapshot = await prisma.seizure.findMany({
      where: { userId: USER_ID },
      select: { id: true, durationSeconds: true },
      orderBy: { id: "asc" },
    });
    await prisma.$executeRawUnsafe(BACKFILL);
    const again = await prisma.seizure.findMany({
      where: { userId: USER_ID },
      select: { id: true, durationSeconds: true },
      orderBy: { id: "asc" },
    });
    expect(again).toEqual(snapshot);
  });
});
