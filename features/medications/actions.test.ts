import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("@/features/auth/auth", () => ({
  auth: { api: { getSession: vi.fn() } },
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    medication: { create: vi.fn(), update: vi.fn(), deleteMany: vi.fn(), count: vi.fn(), findFirst: vi.fn() },
    medicationIntake: { upsert: vi.fn(), deleteMany: vi.fn(), count: vi.fn() },
    $queryRaw: vi.fn(),
  },
}));

import { auth } from "@/features/auth/auth";
import { prisma } from "@/lib/prisma";
import { ACTION_ERROR_MESSAGES } from "@/lib/action-result";
import {
  addMedication,
  cancelIntake,
  deleteMedication,
  recordIntake,
  setMedicationArchived,
  updateMedication,
} from "@/features/medications/actions";
import { fakeMedicationInput } from "@/features/medications/fixtures";
import { MEDICATION_WRITE_RATE_LIMIT } from "@/features/medications/limits";

const getSession = vi.mocked(auth.api.getSession);
const med = vi.mocked(prisma.medication);
const intake = vi.mocked(prisma.medicationIntake);
const queryRaw = vi.mocked(prisma.$queryRaw);

// Ligne Prisma d'un traitement fictif
const row = {
  id: "m1", name: "Médicament fictif A", dose: "500", doseUnit: "mg", frequency: "daily", weekDays: [],
  times: ["08:00"], startDate: "2026-01-01", endDate: null, instructions: "Note très personnelle",
  remindersEnabled: false, reminderMinutesBefore: 0, archivedAt: null,
};

// Simule la table ActionRateLimit : un compteur par couple (userId, action)
function simulateRateLimitTable() {
  const counters = new Map<string, number>();
  queryRaw.mockImplementation((async (_sql: TemplateStringsArray, userId: string, action: string) => {
    const key = `${userId}:${action}`;
    const next = (counters.get(key) ?? 0) + 1;
    counters.set(key, next);
    return [{ count: next }];
  }) as never);
}

const valid = { ...fakeMedicationInput(), instructions: "Note très personnelle" };
const error = (code: keyof typeof ACTION_ERROR_MESSAGES) => ({
  ok: false,
  error: { code, message: ACTION_ERROR_MESSAGES[code] },
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  getSession.mockResolvedValue({ user: { id: "user-a" } } as never);
  med.create.mockResolvedValue(row as never);
  med.update.mockResolvedValue(row as never);
  med.findFirst.mockResolvedValue(row as never);
  med.deleteMany.mockResolvedValue({ count: 1 });
  med.count.mockResolvedValue(0);
  intake.count.mockResolvedValue(0);
  intake.deleteMany.mockResolvedValue({ count: 1 });
  intake.upsert.mockResolvedValue({
    id: "i1", medicationId: "m1", scheduledDate: "2026-12-05", scheduledTime: "08:00", status: "taken",
    recordedAt: new Date("2026-12-05T07:00:00Z"),
  } as never);
  simulateRateLimitTable();
});

describe("addMedication", () => {
  it("refuse sans session, sans toucher à la base", async () => {
    getSession.mockResolvedValue(null);
    expect(await addMedication(valid)).toEqual(error("unauthenticated"));
    expect(med.create).not.toHaveBeenCalled();
  });

  it("impose le userId de la session et renvoie un traitement sans userId", async () => {
    const result = await addMedication({ ...valid, userId: "user-b" } as never);
    expect(med.create.mock.calls[0][0].data.userId).toBe("user-a");
    expect(result).toMatchObject({ ok: true, data: { id: "m1", archived: false } });
    expect(result.ok && "userId" in result.data).toBe(false);
  });

  it("applique la limite de débit par utilisateur", async () => {
    for (let i = 0; i < MEDICATION_WRITE_RATE_LIMIT.max; i++) {
      expect((await addMedication(valid)).ok).toBe(true);
    }
    expect(await addMedication(valid)).toEqual(error("rate_limited"));
  });

  it("renvoie internal et ne journalise aucune donnée du traitement", async () => {
    med.create.mockRejectedValue(new Error(`insert failed: ${valid.name} ${valid.instructions}`));
    expect(await addMedication(valid)).toEqual(error("internal"));
    const logged = vi.mocked(console.error).mock.calls.flat().join(" ");
    expect(logged).toContain("addMedication");
    expect(logged).not.toContain("fictif");
    expect(logged).not.toContain("personnelle");
  });
});

describe("updateMedication, setMedicationArchived et deleteMedication", () => {
  it("filtrent chaque écriture par l'utilisateur de la session", async () => {
    await updateMedication("m1", valid);
    expect(med.update.mock.calls[0][0].where).toEqual({ id: "m1", userId: "user-a" });

    await setMedicationArchived("m1", true);
    expect(med.update.mock.calls[1][0]).toMatchObject({ where: { id: "m1", userId: "user-a" } });
    expect(med.update.mock.calls[1][0].data.archivedAt).toBeInstanceOf(Date);

    await setMedicationArchived("m1", false);
    expect(med.update.mock.calls[2][0].data).toEqual({ archivedAt: null });

    expect(await deleteMedication("m1")).toEqual({ ok: true, data: null });
    expect(med.deleteMany).toHaveBeenCalledWith({ where: { id: "m1", userId: "user-a" } });
  });

  it("renvoie not_found pour le traitement d'un autre utilisateur", async () => {
    med.update.mockRejectedValue(Object.assign(new Error("No record"), { code: "P2025" }));
    med.deleteMany.mockResolvedValue({ count: 0 });
    expect(await updateMedication("m1", valid)).toMatchObject({ ok: false, error: { code: "not_found" } });
    expect(await setMedicationArchived("m1", true)).toMatchObject({ ok: false, error: { code: "not_found" } });
    expect(await deleteMedication("m1")).toMatchObject({ ok: false, error: { code: "not_found" } });
  });
});

describe("recordIntake et cancelIntake", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-05T11:00:00Z")); // 12:00 à Paris
  });
  afterEach(() => vi.useRealTimers());

  it("vérifie le propriétaire du traitement avant d'enregistrer la prise", async () => {
    const result = await recordIntake({ medicationId: "m1", date: "2026-12-05", time: "08:00", status: "taken" });
    expect(med.findFirst.mock.calls[0][0]).toMatchObject({ where: { id: "m1", userId: "user-a" } });
    expect(intake.upsert.mock.calls[0][0].create.userId).toBe("user-a");
    expect(result).toMatchObject({ ok: true, data: { status: "taken", recordedAt: "2026-12-05T07:00:00.000Z" } });
  });

  it("refuse une prise sur le traitement d'un autre utilisateur", async () => {
    med.findFirst.mockResolvedValue(null);
    expect(await recordIntake({ medicationId: "m1", date: "2026-12-05", time: "08:00", status: "taken" })).toMatchObject({
      ok: false,
      error: { code: "not_found" },
    });
    expect(intake.upsert).not.toHaveBeenCalled();
  });

  it("filtre l'annulation par l'utilisateur de la session", async () => {
    expect(await cancelIntake("i1")).toEqual({ ok: true, data: null });
    expect(intake.deleteMany).toHaveBeenCalledWith({ where: { id: "i1", userId: "user-a" } });
    getSession.mockResolvedValue(null);
    expect(await cancelIntake("i1")).toEqual(error("unauthenticated"));
  });
});
