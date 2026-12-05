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
  timeZone: "Europe/Paris",
  type: "ABSENCE" as const,
  durationSeconds: 20,
  triggers: ["FATIGUE" as const],
  notes: null,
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
    expect(await updateSeizure(id, { ...input, type: "MYOCLONIC" })).toEqual({
      ok: false,
      error: { code: "not_found", message: "Cette crise est introuvable. Recharge la page." },
    });

    const row = await prisma.seizure.findUnique({ where: { id } });
    expect(row?.type).toBe("ABSENCE");
    expect(row?.userId).toBe("test-user-a");
  });

  it("l'utilisateur A peut modifier sa propre crise", async () => {
    const id = await createSeizureAs("test-user-a");

    const updated = await updateSeizure(id, {
      ...input,
      type: "MYOCLONIC",
      durationSeconds: 45,
      triggers: ["STRESS", "FATIGUE"],
      notes: "Note fictive",
    });

    expect(updated.ok && updated.data.type).toBe("MYOCLONIC");
    const row = await prisma.seizure.findUnique({ where: { id } });
    expect(row?.type).toBe("MYOCLONIC");
    expect(row?.durationSeconds).toBe(45);
    expect(row?.triggers).toEqual(["FATIGUE", "STRESS"]);
    expect(row?.notes).toBe("Note fictive");
    expect(row?.userId).toBe("test-user-a");
  });

  it("enregistre l'instant, le fuseau et les codes, sans aucune colonne de l'ancien format", async () => {
    const id = await createSeizureAs("test-user-a", { durationSeconds: 90, duration: "30 seccc", trigger: "Stress" });

    const row = await prisma.seizure.findUnique({ where: { id } });
    expect(row).toMatchObject({
      occurredAt: new Date("2026-11-25T07:30:00.000Z"),
      timeZone: "Europe/Paris",
      type: "ABSENCE",
      durationSeconds: 90,
      triggers: ["FATIGUE"],
      notes: null,
      legacyDate: null,
      legacyTime: null,
      legacyType: null,
      legacyDuration: null,
      legacyTrigger: null,
    });
  });

  it("renvoie la date et l'heure locales calculées à partir de l'instant enregistré", async () => {
    connectedAs("test-user-a");
    const result = await addSeizure({ ...input, date: "2026-07-01", time: "00:15", timeZone: "Asia/Tokyo" });
    expect(result.ok && [result.data.date, result.data.time, result.data.timeZone]).toEqual([
      "2026-07-01",
      "00:15",
      "Asia/Tokyo",
    ]);
    // 00:15 à Tokyo (+09:00) = 15:15 UTC la veille
    expect(result.ok && result.data.occurredAt).toBe("2026-06-30T15:15:00.000Z");
  });

  it("une modification efface les anciennes colonnes d'une crise convertie", async () => {
    const id = await createSeizureAs("test-user-a");
    // Crise telle qu'après la migration : anciennes colonnes encore remplies
    await prisma.seizure.update({
      where: { id },
      data: { legacyDate: "2026-11-25", legacyTime: "08:30", legacyType: "Absence", legacyDuration: "20 s", legacyTrigger: "Fatigue" },
    });

    await updateSeizure(id, { ...input, type: "FOCAL" });

    const row = await prisma.seizure.findUnique({ where: { id } });
    expect(row).toMatchObject({ type: "FOCAL", legacyDate: null, legacyType: null, legacyTrigger: null });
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
    expect(row?.occurredAt).toEqual(new Date("2026-11-25T07:30:00.000Z"));
  });

  it("renvoie not_found pour une crise inexistante", async () => {
    expect(await updateSeizure("crise-inexistante", input)).toMatchObject({
      ok: false,
      error: { code: "not_found" },
    });
  });

  it("enregistre une durée null quand elle n'est pas précisée", async () => {
    const id = await createSeizureAs("test-user-a");

    await updateSeizure(id, { ...input, durationSeconds: null });

    const row = await prisma.seizure.findUnique({ where: { id } });
    expect(row?.durationSeconds).toBeNull();
  });
});

describe("plafond de crises par utilisateur", () => {
  it("refuse l'ajout quand l'utilisateur a déjà atteint le plafond", async () => {
    const { MAX_SEIZURES_PER_USER } = await import("@/features/calendar/limits");
    await prisma.seizure.deleteMany({ where: { userId: "test-user-b" } });
    await prisma.seizure.createMany({
      data: Array.from({ length: MAX_SEIZURES_PER_USER }, () => ({
        occurredAt: new Date("2026-11-25T07:30:00.000Z"),
        timeZone: "Europe/Paris",
        type: "ABSENCE" as const,
        userId: "test-user-b",
      })),
    });

    connectedAs("test-user-b");
    const result = await addSeizure(input);

    expect(result).toMatchObject({ ok: false, error: { code: "limit_reached" } });
    expect(await prisma.seizure.count({ where: { userId: "test-user-b" } })).toBe(MAX_SEIZURES_PER_USER);
    await prisma.seizure.deleteMany({ where: { userId: "test-user-b" } });
  }, 60_000);
});

describe("lecture des crises", () => {
  it("listSeizures ne renvoie que les crises de l'utilisateur, dans l'ordre chronologique réel", async () => {
    const { listSeizures } = await import("@/features/calendar/repository");
    await prisma.seizure.deleteMany({ where: { userId: { in: USERS } } });
    // 09:00 à New York (14:00 UTC) a lieu après 12:00 à Paris (11:00 UTC)
    const ny = await createSeizureAs("test-user-a", { time: "09:00", timeZone: "America/New_York" });
    const paris = await createSeizureAs("test-user-a", { time: "12:00" });
    await createSeizureAs("test-user-b");

    const list = await listSeizures("test-user-a");
    expect(list.map((s) => s.id)).toEqual([paris, ny]);
    expect(list[1]).toMatchObject({ date: "2026-11-25", time: "09:00", timeZone: "America/New_York" });
  });

  it("listSeizures ignore une crise pas encore convertie au lieu d'échouer", async () => {
    const { listSeizures } = await import("@/features/calendar/repository");
    await prisma.seizure.deleteMany({ where: { userId: { in: USERS } } });
    // Ligne écrite par l'ancien code après la migration : seules les anciennes colonnes sont remplies
    await prisma.seizure.create({
      data: { userId: "test-user-a", legacyDate: "2026-11-25", legacyTime: "08:30", legacyType: "Absence", legacyDuration: "20 s", legacyTrigger: "Fatigue" },
    });

    expect(await listSeizures("test-user-a")).toEqual([]);
  });
});
