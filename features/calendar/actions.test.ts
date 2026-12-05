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
import { ACTION_ERROR_MESSAGES } from "@/lib/action-result";
import { addSeizure, deleteSeizure, updateSeizure } from "@/features/calendar/actions";
import { MAX_SEIZURES_PER_USER, SEIZURE_WRITE_RATE_LIMIT } from "@/features/calendar/limits";
import { fakeSeizure } from "@/features/calendar/fixtures";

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
  timeZone: "Europe/Paris",
  type: "ABSENCE" as const,
  durationSeconds: 20,
  triggers: ["FATIGUE" as const],
  notes: null,
};

// Ligne renvoyée par Prisma pour `valid` (08:30 à Paris = 07:30 UTC), et crise attendue
const dbRow = (id: string) => ({
  id,
  occurredAt: new Date("2026-11-25T07:30:00.000Z"),
  timeZone: "Europe/Paris",
  type: "ABSENCE",
  durationSeconds: 20,
  triggers: ["FATIGUE"],
  notes: null,
});
const expected = (id: string) =>
  fakeSeizure({ id, date: "2026-11-25", time: "08:30", durationSeconds: 20, triggers: ["FATIGUE"] });

const unauthenticated = {
  ok: false,
  error: { code: "unauthenticated", message: ACTION_ERROR_MESSAGES.unauthenticated },
};
const rateLimited = {
  ok: false,
  error: { code: "rate_limited", message: ACTION_ERROR_MESSAGES.rate_limited },
};
const internal = {
  ok: false,
  error: { code: "internal", message: ACTION_ERROR_MESSAGES.internal },
};

// Erreur Prisma « enregistrement introuvable », avec un message technique à ne pas exposer
function prismaNotFound() {
  return Object.assign(new Error("No record was found for an update. secret-detail"), {
    name: "PrismaClientKnownRequestError",
    code: "P2025",
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  getSession.mockResolvedValue({ user: { id: "user-a" } } as never);
  create.mockResolvedValue(dbRow("n1") as never);
  update.mockResolvedValue(dbRow("abc") as never);
  deleteMany.mockResolvedValue({ count: 1 });
  count.mockResolvedValue(0);
  simulateRateLimitTable();
});

describe("addSeizure", () => {
  it("renvoie unauthenticated sans session", async () => {
    getSession.mockResolvedValue(null as never);
    expect(await addSeizure(valid)).toEqual(unauthenticated);
    expect(create).not.toHaveBeenCalled();
  });

  it("renvoie invalid_input avec le message du schéma", async () => {
    expect(await addSeizure({ ...valid, time: "25:00" })).toEqual({
      ok: false,
      error: { code: "invalid_input", message: "Heure invalide" },
    });
    expect(create).not.toHaveBeenCalled();
  });

  it("associe la crise à l'utilisateur de la session, pas à un userId injecté", async () => {
    await addSeizure({ ...valid, userId: "pirate" } as never);
    expect(create.mock.calls[0][0].data.userId).toBe("user-a");
  });

  it("renvoie la crise créée dans data, avec sa date et son heure locales", async () => {
    expect(await addSeizure(valid)).toEqual({ ok: true, data: expected("n1") });
  });

  it("écrit l'instant calculé et les codes, jamais de champ texte de l'ancien format", async () => {
    await addSeizure({ ...valid, duration: "30 s", trigger: "Stress" } as never);
    expect(create.mock.calls[0][0].data).toEqual({
      userId: "user-a",
      occurredAt: new Date("2026-11-25T07:30:00.000Z"),
      timeZone: "Europe/Paris",
      type: "ABSENCE",
      durationSeconds: 20,
      triggers: ["FATIGUE"],
      notes: null,
    });
  });

  it("compte les crises de l'utilisateur connecté uniquement", async () => {
    await addSeizure(valid);
    expect(count).toHaveBeenCalledWith({ where: { userId: "user-a" } });
  });

  it("renvoie limit_reached au-delà du plafond de crises", async () => {
    count.mockResolvedValue(MAX_SEIZURES_PER_USER);
    expect(await addSeizure(valid)).toEqual({
      ok: false,
      error: {
        code: "limit_reached",
        message: "Limite de 10 000 crises atteinte. Supprime d'anciennes crises avant d'en ajouter.",
      },
    });
    expect(create).not.toHaveBeenCalled();
  });

  it(`renvoie rate_limited au-delà de ${SEIZURE_WRITE_RATE_LIMIT.max} appels par minute`, async () => {
    for (let i = 0; i < SEIZURE_WRITE_RATE_LIMIT.max; i++) {
      expect((await addSeizure(valid)).ok).toBe(true);
    }
    expect(await addSeizure(valid)).toEqual(rateLimited);
    expect(create).toHaveBeenCalledTimes(SEIZURE_WRITE_RATE_LIMIT.max);
  });

  it("compte la limite par utilisateur de la session", async () => {
    for (let i = 0; i < SEIZURE_WRITE_RATE_LIMIT.max; i++) await addSeizure(valid);
    getSession.mockResolvedValue({ user: { id: "user-b" } } as never);
    expect((await addSeizure(valid)).ok).toBe(true);
  });

  it("compte aussi les appels invalides dans la limite", async () => {
    for (let i = 0; i < SEIZURE_WRITE_RATE_LIMIT.max; i++) {
      expect((await addSeizure({ ...valid, time: "99:99" })).ok).toBe(false);
    }
    expect(await addSeizure(valid)).toEqual(rateLimited);
  });

  it("renvoie internal sans détail technique quand la base échoue", async () => {
    create.mockRejectedValue(new Error("connection refused at db.example:5432"));
    const result = await addSeizure(valid);
    expect(result).toEqual(internal);
    expect(JSON.stringify(result)).not.toContain("5432");
  });

  it("ne journalise ni le message de l'erreur ni le contenu de la crise", async () => {
    create.mockRejectedValue(new Error("valeur Crise tonico-clonique"));
    await addSeizure({ ...valid, type: "TONIC_CLONIC", notes: "Note fictive" });
    const logged = vi.mocked(console.error).mock.calls.flat().join(" ");
    expect(logged).toContain("addSeizure");
    expect(logged).not.toContain("tonico");
    expect(logged).not.toContain("TONIC");
    expect(logged).not.toContain("Note fictive");
    expect(logged).not.toContain("08:30");
  });

  it("renvoie internal si la session ne peut pas être lue", async () => {
    getSession.mockRejectedValue(new Error("boom"));
    expect(await addSeizure(valid)).toEqual(internal);
  });
});

describe("updateSeizure", () => {
  it("renvoie unauthenticated sans session", async () => {
    getSession.mockResolvedValue(null as never);
    expect(await updateSeizure("abc", valid)).toEqual(unauthenticated);
    expect(update).not.toHaveBeenCalled();
  });

  it("renvoie invalid_input pour une entrée invalide, sans toucher à la base", async () => {
    const result = await updateSeizure("abc", { ...valid, type: "Inconnu" } as never);
    expect(result).toEqual({ ok: false, error: { code: "invalid_input", message: "Type invalide" } });
    expect(update).not.toHaveBeenCalled();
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

  it("renvoie la crise modifiée dans data", async () => {
    expect(await updateSeizure("abc", valid)).toEqual({ ok: true, data: expected("abc") });
  });

  it("remet à null les anciennes colonnes texte de la crise modifiée", async () => {
    await updateSeizure("abc", valid);
    expect(update.mock.calls[0][0].data).toMatchObject({
      legacyDate: null,
      legacyTime: null,
      legacyType: null,
      legacyDuration: null,
      legacyTrigger: null,
    });
  });

  it("renvoie not_found sans détail quand la crise n'existe pas ou appartient à un autre", async () => {
    update.mockRejectedValue(prismaNotFound());
    const result = await updateSeizure("abc", valid);
    expect(result).toEqual({
      ok: false,
      error: { code: "not_found", message: "Cette crise est introuvable. Recharge la page." },
    });
    expect(JSON.stringify(result)).not.toMatch(/record|secret|P2025/i);
  });

  it("renvoie internal pour une autre erreur de base", async () => {
    update.mockRejectedValue(new Error("deadlock detected"));
    expect(await updateSeizure("abc", valid)).toEqual(internal);
  });

  it(`renvoie rate_limited au-delà de ${SEIZURE_WRITE_RATE_LIMIT.max} appels par minute`, async () => {
    for (let i = 0; i < SEIZURE_WRITE_RATE_LIMIT.max; i++) {
      expect((await updateSeizure("abc", valid)).ok).toBe(true);
    }
    expect(await updateSeizure("abc", valid)).toEqual(rateLimited);
    expect(update).toHaveBeenCalledTimes(SEIZURE_WRITE_RATE_LIMIT.max);
  });

  it("ne partage pas son compteur avec addSeizure", async () => {
    for (let i = 0; i < SEIZURE_WRITE_RATE_LIMIT.max; i++) await addSeizure(valid);
    expect((await updateSeizure("abc", valid)).ok).toBe(true);
  });
});

describe("deleteSeizure", () => {
  it("renvoie unauthenticated sans session", async () => {
    getSession.mockResolvedValue(null as never);
    expect(await deleteSeizure("abc")).toEqual(unauthenticated);
    expect(deleteMany).not.toHaveBeenCalled();
  });

  it("filtre la suppression sur l'id ET l'utilisateur connecté", async () => {
    expect(await deleteSeizure("abc")).toEqual({ ok: true, data: null });
    expect(deleteMany).toHaveBeenCalledWith({ where: { id: "abc", userId: "user-a" } });
  });

  it("renvoie not_found quand aucune crise de l'utilisateur ne correspond", async () => {
    deleteMany.mockResolvedValue({ count: 0 });
    expect((await deleteSeizure("abc")).ok).toBe(false);
    expect(await deleteSeizure("abc")).toMatchObject({ error: { code: "not_found" } });
  });

  it("renvoie internal quand la base échoue", async () => {
    deleteMany.mockRejectedValue(new Error("timeout"));
    expect(await deleteSeizure("abc")).toEqual(internal);
  });
});
