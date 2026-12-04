import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("@/features/auth/auth", () => ({
  auth: { api: { getSession: vi.fn() } },
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    seizure: { create: vi.fn(), update: vi.fn(), deleteMany: vi.fn(), count: vi.fn() },
    $queryRaw: vi.fn(),
  },
}));

import { auth } from "@/features/auth/auth";
import { prisma } from "@/lib/prisma";
import { addSeizure, deleteSeizure, updateSeizure } from "@/features/calendar/actions";
import { MAX_SEIZURES_PER_USER, SEIZURE_WRITE_RATE_LIMIT } from "@/features/calendar/limits";
import { RATE_LIMIT_MESSAGE } from "@/lib/rate-limit";

const getSession = vi.mocked(auth.api.getSession);
const create = vi.mocked(prisma.seizure.create);
const update = vi.mocked(prisma.seizure.update);
const deleteMany = vi.mocked(prisma.seizure.deleteMany);
const count = vi.mocked(prisma.seizure.count);
const queryRaw = vi.mocked(prisma.$queryRaw);

// Simule la table ActionRateLimit : un compteur par couple (userId, action),
// remis à zéro entre les tests. Les valeurs SQL arrivent après le gabarit.
let counters = new Map<string, number>();
function simulateRateLimitTable() {
  counters = new Map();
  queryRaw.mockImplementation((async (_sql: TemplateStringsArray, userId: string, action: string) => {
    const key = `${userId}:${action}`;
    const next = (counters.get(key) ?? 0) + 1;
    counters.set(key, next);
    return [{ count: next }];
  }) as never);
}

const valid = {
  date: "2026-11-25",
  time: "08:30",
  type: "Absence",
  duration: "20 s",
  trigger: "Fatigue",
};

beforeEach(() => {
  vi.clearAllMocks();
  getSession.mockResolvedValue({ user: { id: "user-a" } } as never);
  create.mockResolvedValue({} as never);
  update.mockResolvedValue({} as never);
  count.mockResolvedValue(0);
  simulateRateLimitTable();
});

describe("addSeizure", () => {
  it("refuse sans session", async () => {
    getSession.mockResolvedValue(null as never);
    await expect(addSeizure(valid)).rejects.toThrow("Non connecté");
    expect(create).not.toHaveBeenCalled();
  });

  it.each([
    ["date mal formée", { date: "25/11/2026" }, "Date invalide"],
    ["heure hors plage", { time: "25:00" }, "Heure invalide"],
    ["minutes hors plage", { time: "12:60" }, "Heure invalide"],
    ["type hors liste", { type: "Inconnu" }, "Type invalide"],
    ["déclencheur hors liste", { trigger: "Inconnu" }, "Déclencheur invalide"],
    ["date inexistante", { date: "2026-02-30" }, "Date invalide"],
    ["date trop lointaine", { date: "2999-01-01" }, "Date trop éloignée dans le futur"],
  ])("rejette : %s", async (_label, override, message) => {
    await expect(addSeizure({ ...valid, ...override })).rejects.toThrow(message);
    expect(create).not.toHaveBeenCalled();
  });

  it("utilise « Non précisée » quand la durée est vide", async () => {
    await addSeizure({ ...valid, duration: "   " });
    expect(create.mock.calls[0][0].data.duration).toBe("Non précisée");
  });

  it("tronque la durée à 50 caractères", async () => {
    await addSeizure({ ...valid, duration: "x".repeat(80) });
    expect(create.mock.calls[0][0].data.duration).toHaveLength(50);
  });

  it("associe la crise à l'utilisateur de la session, pas à un userId injecté", async () => {
    await addSeizure({ ...valid, userId: "pirate" } as never);
    expect(create.mock.calls[0][0].data.userId).toBe("user-a");
  });

  it("renvoie la crise créée avec ok: true", async () => {
    create.mockResolvedValue({ id: "n1", ...valid } as never);
    expect(await addSeizure(valid)).toEqual({ ok: true, seizure: { id: "n1", ...valid } });
  });

  it("compte les crises de l'utilisateur connecté uniquement", async () => {
    await addSeizure(valid);
    expect(count).toHaveBeenCalledWith({ where: { userId: "user-a" } });
  });

  it("accepte la dernière crise sous le plafond", async () => {
    count.mockResolvedValue(MAX_SEIZURES_PER_USER - 1);
    expect((await addSeizure(valid)).ok).toBe(true);
    expect(create).toHaveBeenCalledTimes(1);
  });

  it("refuse au-delà du plafond de crises avec un message clair", async () => {
    count.mockResolvedValue(MAX_SEIZURES_PER_USER);
    expect(await addSeizure(valid)).toEqual({
      ok: false,
      error: "Limite de 10 000 crises atteinte. Supprime d'anciennes crises avant d'en ajouter.",
    });
    expect(create).not.toHaveBeenCalled();
  });

  it(`refuse au-delà de ${SEIZURE_WRITE_RATE_LIMIT.max} appels par minute`, async () => {
    for (let i = 0; i < SEIZURE_WRITE_RATE_LIMIT.max; i++) {
      expect((await addSeizure(valid)).ok).toBe(true);
    }
    expect(await addSeizure(valid)).toEqual({ ok: false, error: RATE_LIMIT_MESSAGE });
    expect(create).toHaveBeenCalledTimes(SEIZURE_WRITE_RATE_LIMIT.max);
  });

  it("compte la limite par utilisateur de la session", async () => {
    for (let i = 0; i < SEIZURE_WRITE_RATE_LIMIT.max; i++) await addSeizure(valid);
    getSession.mockResolvedValue({ user: { id: "user-b" } } as never);
    expect((await addSeizure(valid)).ok).toBe(true);
  });

  it("compte aussi les appels invalides dans la limite", async () => {
    for (let i = 0; i < SEIZURE_WRITE_RATE_LIMIT.max; i++) {
      await expect(addSeizure({ ...valid, time: "99:99" })).rejects.toThrow("Heure invalide");
    }
    expect(await addSeizure(valid)).toEqual({ ok: false, error: RATE_LIMIT_MESSAGE });
  });
});

describe("deleteSeizure", () => {
  it("refuse sans session", async () => {
    getSession.mockResolvedValue(null as never);
    await expect(deleteSeizure("abc")).rejects.toThrow("Non connecté");
    expect(deleteMany).not.toHaveBeenCalled();
  });

  it("filtre la suppression sur l'id ET l'utilisateur connecté", async () => {
    await deleteSeizure("abc");
    expect(deleteMany).toHaveBeenCalledWith({ where: { id: "abc", userId: "user-a" } });
  });
});

describe("updateSeizure", () => {
  it("refuse sans session", async () => {
    getSession.mockResolvedValue(null as never);
    await expect(updateSeizure("abc", valid)).rejects.toThrow("Non connecté");
    expect(update).not.toHaveBeenCalled();
  });

  it.each([
    ["date mal formée", { date: "25/11/2026" }, "Date invalide"],
    ["heure hors plage", { time: "25:00" }, "Heure invalide"],
    ["minutes hors plage", { time: "12:60" }, "Heure invalide"],
    ["type hors liste", { type: "Inconnu" }, "Type invalide"],
    ["déclencheur hors liste", { trigger: "Inconnu" }, "Déclencheur invalide"],
    ["date inexistante", { date: "2026-02-30" }, "Date invalide"],
    ["date trop lointaine", { date: "2999-01-01" }, "Date trop éloignée dans le futur"],
  ])("rejette : %s", async (_label, override, message) => {
    await expect(updateSeizure("abc", { ...valid, ...override })).rejects.toThrow(message);
    expect(update).not.toHaveBeenCalled();
  });

  it("utilise « Non précisée » quand la durée est vide", async () => {
    await updateSeizure("abc", { ...valid, duration: "   " });
    expect(update.mock.calls[0][0].data).toMatchObject({ duration: "Non précisée" });
  });

  it("tronque la durée à 50 caractères", async () => {
    await updateSeizure("abc", { ...valid, duration: "x".repeat(80) });
    expect(update.mock.calls[0][0].data).toMatchObject({ duration: "x".repeat(50) });
  });

  it("filtre la modification sur l'id ET l'utilisateur connecté", async () => {
    await updateSeizure("abc", valid);
    expect(update.mock.calls[0][0].where).toEqual({ id: "abc", userId: "user-a" });
  });

  it("ignore un userId injecté : il n'est jamais écrit dans les données", async () => {
    await updateSeizure("abc", { ...valid, userId: "pirate" } as never);
    expect(update.mock.calls[0][0].data).not.toHaveProperty("userId");
    expect(update.mock.calls[0][0].where).toEqual({ id: "abc", userId: "user-a" });
  });

  it(`refuse au-delà de ${SEIZURE_WRITE_RATE_LIMIT.max} appels par minute`, async () => {
    for (let i = 0; i < SEIZURE_WRITE_RATE_LIMIT.max; i++) {
      expect((await updateSeizure("abc", valid)).ok).toBe(true);
    }
    expect(await updateSeizure("abc", valid)).toEqual({ ok: false, error: RATE_LIMIT_MESSAGE });
    expect(update).toHaveBeenCalledTimes(SEIZURE_WRITE_RATE_LIMIT.max);
  });

  it("ne partage pas son compteur avec addSeizure", async () => {
    for (let i = 0; i < SEIZURE_WRITE_RATE_LIMIT.max; i++) await addSeizure(valid);
    expect((await updateSeizure("abc", valid)).ok).toBe(true);
  });

  it("propage l'erreur quand aucune crise ne correspond", async () => {
    update.mockRejectedValue(new Error("No record was found for an update."));
    await expect(updateSeizure("abc", valid)).rejects.toThrow();
  });
});
