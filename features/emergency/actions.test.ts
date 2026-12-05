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
import { ACTION_ERROR_MESSAGES } from "@/lib/action-result";
import { saveEmergencyCard } from "@/features/emergency/actions";
import { EMERGENCY_CARD_RATE_LIMIT } from "@/features/emergency/limits";
import { BLANK_EMERGENCY_CARD } from "@/features/emergency/types";

const getSession = vi.mocked(auth.api.getSession);
const upsert = vi.mocked(prisma.emergencyCard.upsert);
const queryRaw = vi.mocked(prisma.$queryRaw);

const card = { ...BLANK_EMERGENCY_CARD, fullName: "Alex", contactPhone: "06 12 34 56 78" };

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  getSession.mockResolvedValue({ user: { id: "user-a" } } as never);
  upsert.mockResolvedValue({} as never);
  // Simule la table ActionRateLimit pour un seul utilisateur et une seule action
  let calls = 0;
  queryRaw.mockImplementation((async () => [{ count: ++calls }]) as never);
});

describe("saveEmergencyCard", () => {
  it("renvoie unauthenticated sans session", async () => {
    getSession.mockResolvedValue(null as never);
    expect(await saveEmergencyCard(card)).toEqual({
      ok: false,
      error: { code: "unauthenticated", message: ACTION_ERROR_MESSAGES.unauthenticated },
    });
    expect(upsert).not.toHaveBeenCalled();
  });

  it("enregistre la fiche de l'utilisateur connecté", async () => {
    expect(await saveEmergencyCard(card)).toEqual({ ok: true, data: null });
    expect(upsert.mock.calls[0][0].where).toEqual({ userId: "user-a" });
  });

  it("ignore un userId injecté", async () => {
    await saveEmergencyCard({ ...card, userId: "pirate" } as never);
    const args = upsert.mock.calls[0][0];
    expect(args.where).toEqual({ userId: "user-a" });
    expect(args.create.userId).toBe("user-a");
    expect(args.update).not.toHaveProperty("userId");
  });

  it("renvoie invalid_input pour un champ trop long", async () => {
    expect(await saveEmergencyCard({ ...card, fullName: "x".repeat(101) })).toEqual({
      ok: false,
      error: { code: "invalid_input", message: "Nom complet : 100 caractères au maximum." },
    });
    expect(upsert).not.toHaveBeenCalled();
  });

  it(`renvoie rate_limited au-delà de ${EMERGENCY_CARD_RATE_LIMIT.max} appels par minute`, async () => {
    for (let i = 0; i < EMERGENCY_CARD_RATE_LIMIT.max; i++) {
      expect((await saveEmergencyCard(card)).ok).toBe(true);
    }
    expect(await saveEmergencyCard(card)).toEqual({
      ok: false,
      error: { code: "rate_limited", message: ACTION_ERROR_MESSAGES.rate_limited },
    });
    expect(upsert).toHaveBeenCalledTimes(EMERGENCY_CARD_RATE_LIMIT.max);
  });

  it("utilise l'utilisateur de la session comme clé de la limite", async () => {
    await saveEmergencyCard(card);
    const [, userId, action] = queryRaw.mock.calls[0] as unknown[];
    expect([userId, action]).toEqual(["user-a", "saveEmergencyCard"]);
  });

  it("renvoie internal sans message technique quand la base échoue", async () => {
    upsert.mockRejectedValue(new Error('Unique constraint failed on "userId" Alex'));
    const result = await saveEmergencyCard(card);
    expect(result).toEqual({
      ok: false,
      error: { code: "internal", message: ACTION_ERROR_MESSAGES.internal },
    });
    const logged = vi.mocked(console.error).mock.calls.flat().join(" ");
    expect(logged).not.toContain("Alex");
  });
});
