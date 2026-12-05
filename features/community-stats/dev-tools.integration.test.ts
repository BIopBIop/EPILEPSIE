import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/prisma";
import {
  devRefreshCommunityStats,
  devRemoveCommunityUsers,
  devSeedCommunityUsers,
} from "@/features/community-stats/dev-tools";
import { getLatestSnapshot } from "@/features/community-stats/repository";

// Base de test : génère les comptes fictifs, recalcule, puis les supprime.
const FAKE = { id: { startsWith: "dev-stats-" } };

beforeAll(() => vi.stubEnv("ENABLE_DEV_LOGIN", "true"));

afterAll(async () => {
  await prisma.user.deleteMany({ where: FAKE });
  vi.unstubAllEnvs();
});

describe("outils de développement (base de test)", () => {
  it("génère 40 comptes fictifs, deux fois de suite sans doublon", async () => {
    expect((await devSeedCommunityUsers()).ok).toBe(true);
    const seed = await devSeedCommunityUsers();
    expect(seed).toMatchObject({ ok: true, data: { users: 40, consenting: 36 } });
    expect(await prisma.user.count({ where: FAKE })).toBe(40);
    expect(await prisma.statsConsent.count({ where: { userId: { startsWith: "dev-stats-" } } })).toBe(38);
  });

  it("recalcule tout de suite : les fictifs consentants sont comptés et la page a des données", async () => {
    const result = await devRefreshCommunityStats();
    if (!result.ok) throw new Error(result.error.message);
    expect(result.data.contributors).toBeGreaterThanOrEqual(36);

    const snapshot = await getLatestSnapshot();
    expect(snapshot?.computedAt).toBe(result.data.computedAt);
    expect(snapshot?.views["all|all|all"]?.byType.items.length).toBeGreaterThan(0);
    expect(JSON.stringify(snapshot)).not.toMatch(/dev-stats|Participant fictif/);
  });

  it("supprime les comptes fictifs et leurs données en cascade", async () => {
    expect(await devRemoveCommunityUsers()).toEqual({ ok: true, data: { users: 40 } });
    expect(await prisma.user.count({ where: FAKE })).toBe(0);
    expect(await prisma.seizure.count({ where: { userId: { startsWith: "dev-stats-" } } })).toBe(0);
  });
});
