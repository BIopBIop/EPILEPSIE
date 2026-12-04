import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("@/features/auth/auth", () => ({
  auth: { api: { getSession: vi.fn() } },
}));
vi.mock("@/lib/prisma", () => ({
  prisma: { emergencyCard: { upsert: vi.fn() }, $queryRaw: vi.fn() },
}));

import { auth } from "@/features/auth/auth";
import { prisma } from "@/lib/prisma";
import { saveEmergencyCard } from "@/features/emergency/actions";
import { EMERGENCY_CARD_RATE_LIMIT } from "@/features/emergency/limits";
import { BLANK_EMERGENCY_CARD } from "@/features/emergency/types";
import { RATE_LIMIT_MESSAGE } from "@/lib/rate-limit";

const getSession = vi.mocked(auth.api.getSession);
const upsert = vi.mocked(prisma.emergencyCard.upsert);
const queryRaw = vi.mocked(prisma.$queryRaw);

const card = { ...BLANK_EMERGENCY_CARD, fullName: "Alex", contactPhone: "06 12 34 56 78" };

beforeEach(() => {
  vi.clearAllMocks();
  getSession.mockResolvedValue({ user: { id: "user-a" } } as never);
  // Simule la table ActionRateLimit pour un seul utilisateur et une seule action
  let calls = 0;
  queryRaw.mockImplementation((async () => [{ count: ++calls }]) as never);
});

describe("saveEmergencyCard", () => {
  it("refuse sans session", async () => {
    getSession.mockResolvedValue(null as never);
    await expect(saveEmergencyCard(card)).rejects.toThrow("Non connecté");
    expect(upsert).not.toHaveBeenCalled();
  });

  it("enregistre la fiche de l'utilisateur connecté", async () => {
    expect(await saveEmergencyCard(card)).toEqual({ ok: true });
    expect(upsert.mock.calls[0][0].where).toEqual({ userId: "user-a" });
  });

  it("rejette un champ trop long", async () => {
    await expect(saveEmergencyCard({ ...card, fullName: "x".repeat(101) })).rejects.toThrow("Champ trop long");
    expect(upsert).not.toHaveBeenCalled();
  });

  it(`refuse au-delà de ${EMERGENCY_CARD_RATE_LIMIT.max} appels par minute`, async () => {
    for (let i = 0; i < EMERGENCY_CARD_RATE_LIMIT.max; i++) {
      expect(await saveEmergencyCard(card)).toEqual({ ok: true });
    }
    expect(await saveEmergencyCard(card)).toEqual({ ok: false, error: RATE_LIMIT_MESSAGE });
    expect(upsert).toHaveBeenCalledTimes(EMERGENCY_CARD_RATE_LIMIT.max);
  });

  it("utilise l'utilisateur de la session comme clé de la limite", async () => {
    await saveEmergencyCard(card);
    const [, userId, action] = queryRaw.mock.calls[0] as unknown[];
    expect([userId, action]).toEqual(["user-a", "saveEmergencyCard"]);
  });
});
