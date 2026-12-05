import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("@/features/auth/auth", () => ({
  auth: { api: { getSession: vi.fn() } },
}));

import { auth } from "@/features/auth/auth";
import { prisma } from "@/lib/prisma";
import { addSeizure, deleteSeizure, updateSeizure } from "@/features/calendar/actions";

const getSession = vi.mocked(auth.api.getSession);
const connectedAs = (id: string) =>
  getSession.mockResolvedValue({ user: { id } } as never);

const USERS = ["test-user-a", "test-user-b"];
const input = {
  date: "2026-11-25",
  time: "08:30",
  type: "Absence",
  durationSeconds: 20,
  trigger: "Fatigue",
};

// Crée une crise au nom de l'utilisateur et renvoie son id
async function createSeizureAs(userId: string, extra: object = {}): Promise<string> {
  connectedAs(userId);
  const result = await addSeizure({ ...input, ...extra } as never);
  if (!result.ok || !result.data.id) throw new Error("La crise créée n'a pas d'id");
  return result.data.id;
}

async function cleanUp() {
  // onDelete: Cascade supprime aussi leurs crises
  await prisma.user.deleteMany({ where: { id: { in: USERS } } });
}

beforeAll(async () => {
  await cleanUp();
  for (const id of USERS) {
    await prisma.user.create({
      data: { id, name: id, email: `${id}@test.local`, emailVerified: true },
    });
  }
});

afterAll(cleanUp);

beforeEach(() => vi.clearAllMocks());

describe("isolation des crises entre utilisateurs", () => {
  it("l'utilisateur B ne peut pas supprimer la crise de A", async () => {
    const id = await createSeizureAs("test-user-a");

    connectedAs("test-user-b");
    expect(await deleteSeizure(id)).toMatchObject({ ok: false, error: { code: "not_found" } });

    const stillThere = await prisma.seizure.findUnique({ where: { id } });
    expect(stillThere).not.toBeNull();
  });

  it("l'utilisateur A peut supprimer sa propre crise", async () => {
    const id = await createSeizureAs("test-user-a");

    expect(await deleteSeizure(id)).toEqual({ ok: true, data: null });

    const gone = await prisma.seizure.findUnique({ where: { id } });
    expect(gone).toBeNull();
  });

  it("une crise créée par A est enregistrée au nom de A, même avec un userId injecté", async () => {
    const id = await createSeizureAs("test-user-a", { userId: "test-user-b" });

    const row = await prisma.seizure.findUnique({ where: { id } });
    expect(row?.userId).toBe("test-user-a");
  });
});

describe("modification des crises", () => {
  it("l'utilisateur B ne peut pas modifier la crise de A", async () => {
    const id = await createSeizureAs("test-user-a");

    connectedAs("test-user-b");
    // Même réponse qu'une crise inexistante : aucun détail ni erreur Prisma
    expect(await updateSeizure(id, { ...input, type: "Myoclonie" })).toEqual({
      ok: false,
      error: { code: "not_found", message: "Cette crise est introuvable. Recharge la page." },
    });

    const row = await prisma.seizure.findUnique({ where: { id } });
    expect(row?.type).toBe("Absence");
    expect(row?.userId).toBe("test-user-a");
  });

  it("l'utilisateur A peut modifier sa propre crise", async () => {
    const id = await createSeizureAs("test-user-a");

    const updated = await updateSeizure(id, { ...input, type: "Myoclonie", durationSeconds: 45 });

    expect(updated.ok && updated.data.type).toBe("Myoclonie");
    const row = await prisma.seizure.findUnique({ where: { id } });
    expect(row?.type).toBe("Myoclonie");
    expect(row?.duration).toBe("45 s");
    expect(row?.durationSeconds).toBe(45);
    expect(row?.userId).toBe("test-user-a");
  });

  it("enregistre les secondes et génère le texte affiché, sans tenir compte d'un texte envoyé", async () => {
    const id = await createSeizureAs("test-user-a", { durationSeconds: 90, duration: "30 seccc" });

    const row = await prisma.seizure.findUnique({ where: { id } });
    expect(row?.durationSeconds).toBe(90);
    expect(row?.duration).toBe("1 min 30 s");
  });

  it("refuse une durée envoyée en texte et n'écrit rien", async () => {
    connectedAs("test-user-a");
    const before = await prisma.seizure.count({ where: { userId: "test-user-a" } });

    expect(await addSeizure({ ...input, durationSeconds: "30 sec" } as never)).toEqual({
      ok: false,
      error: { code: "invalid_input", message: "Durée invalide" },
    });
    expect(await prisma.seizure.count({ where: { userId: "test-user-a" } })).toBe(before);
  });

  it("un userId injecté ne transfère pas la crise à un autre utilisateur", async () => {
    const id = await createSeizureAs("test-user-a");

    await updateSeizure(id, { ...input, userId: "test-user-b" } as never);

    const row = await prisma.seizure.findUnique({ where: { id } });
    expect(row?.userId).toBe("test-user-a");
  });

  it("une modification invalide laisse la crise intacte", async () => {
    const id = await createSeizureAs("test-user-a");

    expect(await updateSeizure(id, { ...input, time: "25:00" })).toEqual({
      ok: false,
      error: { code: "invalid_input", message: "Heure invalide" },
    });

    const row = await prisma.seizure.findUnique({ where: { id } });
    expect(row?.time).toBe("08:30");
  });

  it("renvoie not_found pour une crise inexistante", async () => {
    expect(await updateSeizure("crise-inexistante", input)).toMatchObject({
      ok: false,
      error: { code: "not_found" },
    });
  });

  it("enregistre « Non précisée » quand la durée est null", async () => {
    const id = await createSeizureAs("test-user-a");

    await updateSeizure(id, { ...input, durationSeconds: null });

    const row = await prisma.seizure.findUnique({ where: { id } });
    expect(row?.duration).toBe("Non précisée");
    expect(row?.durationSeconds).toBeNull();
  });
});

describe("plafond de crises par utilisateur", () => {
  it("refuse l'ajout quand l'utilisateur a déjà atteint le plafond", async () => {
    const { MAX_SEIZURES_PER_USER } = await import("@/features/calendar/limits");
    await prisma.seizure.deleteMany({ where: { userId: "test-user-b" } });
    await prisma.seizure.createMany({
      data: Array.from({ length: MAX_SEIZURES_PER_USER }, () => ({ ...input, duration: "20 s", userId: "test-user-b" })),
    });

    connectedAs("test-user-b");
    const result = await addSeizure(input);

    expect(result).toMatchObject({ ok: false, error: { code: "limit_reached" } });
    expect(await prisma.seizure.count({ where: { userId: "test-user-b" } })).toBe(MAX_SEIZURES_PER_USER);
    await prisma.seizure.deleteMany({ where: { userId: "test-user-b" } });
  }, 60_000);
});
