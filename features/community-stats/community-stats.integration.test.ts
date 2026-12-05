import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { computeCommunityStats } from "@/features/community-stats/compute";
import { refreshCommunityStats } from "@/features/community-stats/refresh";
import {
  getLatestSnapshot,
  getStatsConsent,
  loadCommunityStatsInput,
  saveSnapshot,
  saveStatsConsent,
} from "@/features/community-stats/repository";

// Base de test partagée : d'autres comptes (e2e) peuvent avoir consenti. Les vérifications
// comparent donc des écarts avant/après plutôt que des totaux absolus.

const PREFIX = "test-stats-user-";
const USERS = Array.from({ length: 4 }, (_, i) => `${PREFIX}${i}`);
const [A, B, C, D] = USERS;
// Jour réservé au test, loin dans le futur : il ne remplace aucun instantané réel
const TEST_DAY = new Date("2099-01-01T03:00:00Z");

async function cleanUp() {
  // onDelete: Cascade supprime leurs crises, traitements et choix de participation
  await prisma.user.deleteMany({ where: { id: { in: USERS } } });
  await prisma.communityStatsSnapshot.deleteMany({ where: { day: { gte: "2099-01-01" } } });
}

beforeAll(async () => {
  await cleanUp();
  for (const id of USERS) {
    await prisma.user.create({ data: { id, name: `Nom-${id}`, email: `${id}@test.local`, emailVerified: true } });
    await prisma.seizure.create({
      data: {
        userId: id,
        occurredAt: new Date("2026-11-01T10:00:00Z"),
        timeZone: "Europe/Paris",
        type: "FOCAL",
        triggers: ["STRESS"],
        notes: "Note fictive confidentielle",
      },
    });
  }
  await prisma.medication.create({
    data: {
      userId: A, name: "Keppra", dose: "500", doseUnit: "mg", frequency: "daily", weekDays: [],
      times: ["08:00"], startDate: "2026-01-01", instructions: "",
    },
  });
});

afterAll(cleanUp);

describe("consentement", () => {
  it("n'existe pas tant que l'utilisateur n'a pas répondu, puis enregistre son choix", async () => {
    expect(await getStatsConsent(A)).toBeNull();
    await saveStatsConsent(A, true, 1990);
    expect(await getStatsConsent(A)).toEqual({ consented: true, birthYear: 1990 });
  });

  it("un retrait efface l'année de naissance", async () => {
    await saveStatsConsent(B, true, 1985);
    await saveStatsConsent(B, false, 1985);
    expect(await getStatsConsent(B)).toEqual({ consented: false, birthYear: null });
  });
});

describe("données lues pour le calcul", () => {
  it("ne lit que les participants ayant consenti, sans identifiant ni nom ni note", async () => {
    await saveStatsConsent(C, false, null);
    // D n'a jamais répondu : il n'est pas compté
    const input = await loadCommunityStatsInput(TEST_DAY);
    const json = JSON.stringify(input);
    for (const id of USERS) expect(json).not.toContain(id);
    expect(json).not.toContain("Nom-");
    expect(json).not.toContain("Note fictive");
    expect(input.participants.some((p) => p.birthYear === 1990 && p.medicationNames.includes("Keppra"))).toBe(true);
    expect(input.registeredUsers).toBeGreaterThanOrEqual(USERS.length);
  });

  it("prend en compte un nouvel accord et un retrait au calcul suivant", async () => {
    const before = (await loadCommunityStatsInput(TEST_DAY)).participants.length;
    await saveStatsConsent(D, true, null);
    expect((await loadCommunityStatsInput(TEST_DAY)).participants.length).toBe(before + 1);
    await saveStatsConsent(D, false, null);
    expect((await loadCommunityStatsInput(TEST_DAY)).participants.length).toBe(before);
  });
});

describe("instantanés", () => {
  it("un recalcul le même jour remplace l'instantané sans doublon, et le dernier est lu", async () => {
    const deps = { load: loadCommunityStatsInput, save: saveSnapshot };
    const first = await refreshCommunityStats(deps, TEST_DAY);
    const second = await refreshCommunityStats(deps, new Date(TEST_DAY.getTime() + 3_600_000));

    expect(first.day).toBe("2099-01-01");
    expect(second.day).toBe("2099-01-01");
    expect(await prisma.communityStatsSnapshot.count({ where: { day: "2099-01-01" } })).toBe(1);

    const latest = await getLatestSnapshot();
    expect(latest?.computedAt).toBe(second.computedAt);
    // L'instantané ne contient aucun identifiant, nom, email ni note
    const json = JSON.stringify(latest);
    for (const id of USERS) expect(json).not.toContain(id);
    expect(json).not.toMatch(/Nom-|@test\.local|Note fictive/);
  });

  it("supprime les instantanés de plus de 30 jours", async () => {
    const empty = computeCommunityStats({ registeredUsers: 0, participants: [] });
    await saveSnapshot(empty, new Date("2099-01-02T03:00:00Z"));
    await saveSnapshot(empty, new Date("2099-02-15T03:00:00Z"));
    const days = (await prisma.communityStatsSnapshot.findMany({ where: { day: { gte: "2099-01-01" } } })).map(
      (row) => row.day,
    );
    // Sur la base de test, les instantanés réels plus anciens sont eux aussi purgés
    expect(days.sort()).toEqual(["2099-02-15"]);
  });
});

describe("suppression du compte", () => {
  it("supprime le choix de participation en cascade", async () => {
    await prisma.user.delete({ where: { id: A } });
    expect(await prisma.statsConsent.count({ where: { userId: A } })).toBe(0);
  });
});
