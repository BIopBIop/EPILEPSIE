import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: vi.fn(),
    user: { deleteMany: vi.fn(), createMany: vi.fn() },
    statsConsent: { createMany: vi.fn() },
    seizure: { createMany: vi.fn() },
    medication: { createMany: vi.fn() },
  },
}));
vi.mock("@/features/community-stats/repository", () => ({
  loadCommunityStatsInput: vi.fn(),
  saveSnapshot: vi.fn(),
}));

import { prisma } from "@/lib/prisma";
import {
  devRefreshCommunityStats,
  devRemoveCommunityUsers,
  devSeedCommunityUsers,
} from "@/features/community-stats/dev-tools";
import { loadCommunityStatsInput, saveSnapshot } from "@/features/community-stats/repository";

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(prisma.user.deleteMany).mockResolvedValue({ count: 40 } as never);
  vi.mocked(loadCommunityStatsInput).mockResolvedValue({ registeredUsers: 1, participants: [] });
  vi.mocked(saveSnapshot).mockResolvedValue("2026-12-05");
});

afterEach(() => vi.unstubAllEnvs());

describe("outils de développement des statistiques globales", () => {
  it("refusent tout sans ENABLE_DEV_LOGIN=true", async () => {
    vi.stubEnv("ENABLE_DEV_LOGIN", "false");
    for (const action of [devSeedCommunityUsers, devRemoveCommunityUsers, devRefreshCommunityStats]) {
      expect(await action()).toMatchObject({ ok: false, error: { message: "Outils de développement désactivés." } });
    }
    expect(prisma.$transaction).not.toHaveBeenCalled();
    expect(prisma.user.deleteMany).not.toHaveBeenCalled();
    expect(saveSnapshot).not.toHaveBeenCalled();
  });

  it("refusent tout en production, même avec ENABLE_DEV_LOGIN=true", async () => {
    vi.stubEnv("ENABLE_DEV_LOGIN", "true");
    vi.stubEnv("NODE_ENV", "production");
    expect((await devSeedCommunityUsers()).ok).toBe(false);
    expect((await devRefreshCommunityStats()).ok).toBe(false);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it("ne suppriment que les comptes fictifs (préfixe et domaine réservé)", async () => {
    vi.stubEnv("ENABLE_DEV_LOGIN", "true");
    expect(await devRemoveCommunityUsers()).toEqual({ ok: true, data: { users: 40 } });
    expect(prisma.user.deleteMany).toHaveBeenCalledWith({
      where: { id: { startsWith: "dev-stats-" }, email: { endsWith: "@dev-stats.invalid" } },
    });
  });

  it("génèrent les données en une transaction et recalculent à la demande", async () => {
    vi.stubEnv("ENABLE_DEV_LOGIN", "true");
    const seed = await devSeedCommunityUsers();
    expect(seed).toMatchObject({ ok: true, data: { users: 40, consenting: 36 } });
    expect(prisma.$transaction).toHaveBeenCalledOnce();

    const refresh = await devRefreshCommunityStats();
    expect(refresh).toMatchObject({ ok: true, data: { day: "2026-12-05", contributors: 0 } });
  });
});
