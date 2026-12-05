import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { zonedDateTimeToInstant } from "@/lib/time-zone";
import { fakeSeizures } from "@/features/calendar/demo-data";
import { durationLabel } from "@/features/calendar/duration";
import { convertLegacySeizure } from "@/features/calendar/legacy";
import { formatTriggers, seizureTypeLabel } from "@/features/calendar/options";
import { listSeizures } from "@/features/calendar/repository";
import { isValidDateKey } from "@/features/calendar/validate-date";

// Rejoue la conversion SQL de la migration 20261209120000_structure_seizures sur un jeu de
// données réaliste (crises de démonstration dans l'ancien format + cas limites) et vérifie
// qu'elle donne exactement les valeurs de l'application, sans perte, et qu'elle est idempotente.
// Vérifie aussi le script de retour arrière et la compatibilité avec l'ancien code.

const USER_ID = "test-user-structure-backfill";
const tools = { isValidDate: isValidDateKey, toInstant: zonedDateTimeToInstant };

const MIGRATION = readFileSync(
  "prisma/migrations/20261209120000_structure_seizures/migration.sql",
  "utf8",
);
// Seule l'instruction UPDATE est rejouée : les colonnes existent déjà sur la base de test
const CONVERSION = MIGRATION.slice(MIGRATION.indexOf('UPDATE "Seizure" AS s'));
const ROLLBACK = readFileSync("prisma/scripts/retour-arriere-crises.sql", "utf8");

const CREATED_AT = new Date("2026-11-30T10:00:00.000Z");

type Legacy = { date: string; time: string; type: string; trigger: string; duration: string };

// Crises de démonstration remises dans l'ancien format texte
const fromDemo: Legacy[] = fakeSeizures.map((s) => ({
  date: s.date,
  time: s.time,
  type: seizureTypeLabel(s.type),
  trigger: formatTriggers(s.triggers),
  duration: durationLabel(s.durationSeconds),
}));

const base: Legacy = { date: "2026-11-10", time: "08:15", type: "Absence", trigger: "Fatigue", duration: "30 s" };
const EDGE_CASES: Legacy[] = [
  { ...base, date: "2026-03-29", time: "02:30" }, // heure inexistante (passage à l'heure d'été)
  { ...base, date: "2026-10-25", time: "02:30" }, // heure ambiguë (passage à l'heure d'hiver)
  { ...base, date: "2026-07-01", time: "00:15" }, // minuit en été : la veille en UTC
  { ...base, date: "2028-02-29" }, // 29 février d'une année bissextile
  { ...base, date: "2026-02-30" }, // date inexistante
  { ...base, date: "2026-13-01" }, // mois 13
  { ...base, date: "1899-12-31" }, // avant 1900
  { ...base, date: "10/11/2026" }, // format inconnu
  { ...base, date: "" }, // date vide
  { ...base, time: "" }, // heure vide (champ vidé dans l'ancien formulaire)
  { ...base, time: "24:00" }, // heure hors plage
  { ...base, time: "8:15" }, // heure sans zéro
  { ...base, type: "absence" }, // type d'une autre casse
  { ...base, type: "Crise inconnue" }, // type inconnu
  { ...base, type: "Autre" },
  { ...base, trigger: "Chaleur" }, // déclencheur inconnu
  { ...base, trigger: "" },
  { ...base, trigger: "Aucun identifié" },
  { ...base, trigger: "Autre" },
];

const LEGACY_ROWS = [...fromDemo, ...EDGE_CASES];

const STRUCTURED = {
  id: true,
  occurredAt: true,
  timeZone: true,
  type: true,
  triggers: true,
  durationSeconds: true,
  legacyDate: true,
  legacyTime: true,
  legacyType: true,
  legacyDuration: true,
  legacyTrigger: true,
} as const;

async function cleanUp() {
  await prisma.user.deleteMany({ where: { id: USER_ID } });
}

beforeAll(async () => {
  await cleanUp();
  await prisma.user.create({
    data: { id: USER_ID, name: USER_ID, email: `${USER_ID}@test.local`, emailVerified: true },
  });
  // Lignes telles qu'avant la migration : seules les anciennes colonnes sont remplies
  await prisma.seizure.createMany({
    data: LEGACY_ROWS.map((r) => ({
      userId: USER_ID,
      legacyDate: r.date,
      legacyTime: r.time,
      legacyType: r.type,
      legacyTrigger: r.trigger,
      legacyDuration: r.duration,
      createdAt: CREATED_AT,
    })),
  });
});

afterAll(cleanUp);

const rowsOf = () =>
  prisma.seizure.findMany({ where: { userId: USER_ID }, select: STRUCTURED, orderBy: { id: "asc" } });

describe("conversion des crises vers les types structurés", () => {
  it("donne pour chaque crise les valeurs calculées par l'application", async () => {
    await prisma.$executeRawUnsafe(CONVERSION);

    const rows = await rowsOf();
    expect(rows).toHaveLength(LEGACY_ROWS.length);
    for (const row of rows) {
      const expected = convertLegacySeizure(
        { date: row.legacyDate, time: row.legacyTime, type: row.legacyType, trigger: row.legacyTrigger, createdAt: CREATED_AT },
        tools,
      );
      expect({ id: row.id, occurredAt: row.occurredAt, timeZone: row.timeZone, type: row.type, triggers: row.triggers }).toEqual({
        id: row.id,
        occurredAt: expected.occurredAt,
        timeZone: expected.timeZone,
        type: expected.type,
        triggers: expected.triggers,
      });
    }
  });

  it("ne perd rien : les anciennes colonnes restent intactes", async () => {
    const rows = await rowsOf();
    const legacy = rows.map((r) => ({
      date: r.legacyDate,
      time: r.legacyTime,
      type: r.legacyType,
      trigger: r.legacyTrigger,
      duration: r.legacyDuration,
    }));
    expect(legacy).toEqual(expect.arrayContaining(LEGACY_ROWS));
  });

  it("garde la date et l'heure de chaque crise lisible, et le calendrier de démonstration à l'identique", async () => {
    const seizures = await listSeizures(USER_ID);
    expect(seizures).toHaveLength(LEGACY_ROWS.length);

    // Les 30 crises de démonstration ressortent avec la même date, heure, type et déclencheurs
    for (const demo of fakeSeizures) {
      expect(seizures).toContainEqual(
        expect.objectContaining({ date: demo.date, time: demo.time, type: demo.type, triggers: demo.triggers }),
      );
    }

    // Toutes les crises datées lisiblement gardent leur date et leur heure, sauf l'heure
    // inexistante du passage à l'heure d'été, décalée d'une heure (02:30 -> 03:30)
    const readable = LEGACY_ROWS.filter(
      (r) => isValidDateKey(r.date) && /^([01]\d|2[0-3]):[0-5]\d$/.test(r.time),
    );
    const keys = seizures.map((s) => `${s.date} ${s.time}`);
    for (const r of readable) {
      const key = r.date === "2026-03-29" && r.time === "02:30" ? "2026-03-29 03:30" : `${r.date} ${r.time}`;
      expect(keys).toContain(key);
    }
  });

  it("compte les cas non convertis tels quels", async () => {
    const issues = (await rowsOf()).map(
      (row) =>
        convertLegacySeizure(
          { date: row.legacyDate, time: row.legacyTime, type: row.legacyType, trigger: row.legacyTrigger, createdAt: CREATED_AT },
          tools,
        ).issues,
    );
    expect(issues.filter((i) => i.dateFallback)).toHaveLength(8);
    expect(issues.filter((i) => i.unknownType)).toHaveLength(2);
    expect(issues.filter((i) => i.unknownTrigger)).toHaveLength(2);
  });

  it("est idempotente", async () => {
    const snapshot = await rowsOf();
    await prisma.$executeRawUnsafe(CONVERSION);
    expect(await rowsOf()).toEqual(snapshot);
  });

  it("ne remplace jamais une valeur structurée déjà présente", async () => {
    const [first] = await rowsOf();
    await prisma.seizure.update({ where: { id: first.id }, data: { type: "TONIC_CLONIC", triggers: ["STRESS"] } });

    await prisma.$executeRawUnsafe(CONVERSION);

    expect(await prisma.seizure.findUnique({ where: { id: first.id }, select: { type: true, triggers: true } })).toEqual({
      type: "TONIC_CLONIC",
      triggers: ["STRESS"],
    });
  });
});

describe("compatibilité et retour arrière", () => {
  it("l'ancien code peut encore enregistrer une crise, convertie ensuite par la conversion", async () => {
    // Requête de l'ancien client Prisma : il ne connaît aucune des nouvelles colonnes
    await prisma.$executeRaw`
      INSERT INTO "Seizure" (id, "date", "time", "type", "duration", "durationSeconds", "trigger", "userId")
      VALUES ('ancien-code-1', '2026-12-01', '21:40', 'Myoclonie', '10 s', 10, 'Stress', ${USER_ID})`;

    await prisma.$executeRawUnsafe(CONVERSION);

    const row = await prisma.seizure.findUniqueOrThrow({ where: { id: "ancien-code-1" }, select: STRUCTURED });
    expect(row).toMatchObject({
      occurredAt: new Date("2026-12-01T20:40:00.000Z"),
      timeZone: "Europe/Paris",
      type: "MYOCLONIC",
      triggers: ["STRESS"],
      durationSeconds: 10,
    });
  });

  it("le retour arrière remplit les anciennes colonnes des crises écrites par la nouvelle application", async () => {
    const created = await prisma.seizure.create({
      data: {
        userId: USER_ID,
        occurredAt: zonedDateTimeToInstant("2026-12-02", "07:05", "America/New_York"),
        timeZone: "America/New_York",
        type: "FOCAL",
        durationSeconds: 95,
        triggers: ["FATIGUE", "STRESS"],
        notes: "Note fictive",
      },
    });
    const untouched = await rowsOf();

    await prisma.$executeRawUnsafe(ROLLBACK);

    const row = await prisma.seizure.findUniqueOrThrow({ where: { id: created.id }, select: STRUCTURED });
    // Heure locale de la saisie, libellés de l'ancien format, premier déclencheur seulement
    expect(row).toMatchObject({
      legacyDate: "2026-12-02",
      legacyTime: "07:05",
      legacyType: "Crise focale",
      legacyDuration: "1 min 35 s",
      legacyTrigger: "Fatigue",
      // Les colonnes structurées ne bougent pas
      type: "FOCAL",
      triggers: ["FATIGUE", "STRESS"],
    });
    // Les crises jamais modifiées gardent leurs valeurs d'origine (une seule requête : un
    // aller-retour par crise dépassait le délai du test en CI)
    const others = (rows: Awaited<ReturnType<typeof rowsOf>>) => rows.filter((r) => r.id !== created.id);
    expect(others(await rowsOf())).toEqual(others(untouched));
  });

  it.each([
    [null, "Non précisée"],
    [45, "45 s"],
    [120, "2 min"],
    [86_400, "1440 min"],
  ])("le retour arrière écrit la durée %s comme l'application (« %s »)", async (seconds, text) => {
    const created = await prisma.seizure.create({
      data: { userId: USER_ID, occurredAt: new Date(), timeZone: "Europe/Paris", type: "ABSENCE", durationSeconds: seconds },
    });
    await prisma.$executeRawUnsafe(ROLLBACK);
    const row = await prisma.seizure.findUniqueOrThrow({ where: { id: created.id }, select: { legacyDuration: true } });
    expect(row.legacyDuration).toBe(text);
    expect(durationLabel(seconds)).toBe(text);
  });
});
