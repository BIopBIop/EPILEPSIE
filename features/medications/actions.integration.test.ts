import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("@/features/auth/auth", () => ({
  auth: { api: { getSession: vi.fn() } },
}));

import { auth } from "@/features/auth/auth";
import { prisma } from "@/lib/prisma";
import { localNow } from "@/features/appointments/time";
import {
  addMedication,
  cancelIntake,
  deleteMedication,
  recordIntake,
  setMedicationArchived,
  updateMedication,
} from "@/features/medications/actions";
import { fakeMedicationInput } from "@/features/medications/fixtures";
import { listIntakesFrom, listMedications } from "@/features/medications/repository";
import { dueReminders } from "@/features/medications/schedule";

const getSession = vi.mocked(auth.api.getSession);
const connectedAs = (id: string) => getSession.mockResolvedValue({ user: { id } } as never);

const USERS = ["test-trt-user-a", "test-trt-user-b"];
const [A, B] = USERS;

// Traitement quotidien commencé il y a longtemps, prise prévue à 00:00 : elle est
// toujours « passée » aujourd'hui, quelle que soit l'heure d'exécution du test.
const input = { ...fakeMedicationInput(), startDate: "2026-01-01", times: ["00:00"], remindersEnabled: true };

async function createAs(userId: string): Promise<string> {
  connectedAs(userId);
  const result = await addMedication(input);
  if (!result.ok) throw new Error(`Le traitement n'a pas été créé : ${result.error.message}`);
  return result.data.id;
}

async function cleanUp() {
  // onDelete: Cascade supprime aussi leurs traitements et leurs prises
  await prisma.user.deleteMany({ where: { id: { in: USERS } } });
}

beforeAll(async () => {
  await cleanUp();
  for (const id of USERS) {
    await prisma.user.create({ data: { id, name: id, email: `${id}@test.local`, emailVerified: true } });
  }
});

afterAll(cleanUp);

beforeEach(() => vi.clearAllMocks());

describe("isolation des traitements entre utilisateurs", () => {
  it("B ne peut ni consulter, ni modifier, ni archiver, ni supprimer le traitement de A", async () => {
    const id = await createAs(A);

    expect((await listMedications(B)).map((m) => m.id)).not.toContain(id);

    connectedAs(B);
    const notFound = { ok: false, error: { code: "not_found" } };
    expect(await updateMedication(id, { ...input, name: "piratage" })).toMatchObject(notFound);
    expect(await setMedicationArchived(id, true)).toMatchObject(notFound);
    expect(await deleteMedication(id)).toMatchObject(notFound);
    expect(await recordIntake({ medicationId: id, date: localNow().date, time: "00:00", status: "taken" })).toMatchObject(notFound);

    const row = await prisma.medication.findUnique({ where: { id } });
    expect(row).toMatchObject({ name: input.name, archivedAt: null, userId: A });
    expect(await prisma.medicationIntake.count({ where: { medicationId: id } })).toBe(0);
  });

  it("B ne peut pas annuler une prise de A", async () => {
    const id = await createAs(A);
    const recorded = await recordIntake({ medicationId: id, date: localNow().date, time: "00:00", status: "taken" });
    if (!recorded.ok) throw new Error("prise refusée");

    connectedAs(B);
    expect(await cancelIntake(recorded.data.id)).toMatchObject({ ok: false, error: { code: "not_found" } });
    expect(await prisma.medicationIntake.count({ where: { id: recorded.data.id } })).toBe(1);
    expect(await listIntakesFrom(B, "2000-01-01")).toEqual([]);
  });
});

describe("persistance des prises", () => {
  it("une prise est enregistrée une seule fois, avec son statut et son instant", async () => {
    const id = await createAs(A);
    const today = localNow().date;

    const taken = await recordIntake({ medicationId: id, date: today, time: "00:00", status: "taken" });
    const missed = await recordIntake({ medicationId: id, date: today, time: "00:00", status: "missed" });
    expect(taken).toMatchObject({ ok: true, data: { status: "taken" } });
    expect(missed).toMatchObject({ ok: true, data: { status: "missed" } });

    const rows = await prisma.medicationIntake.findMany({ where: { medicationId: id } });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ userId: A, scheduledDate: today, scheduledTime: "00:00", status: "missed" });
    expect(rows[0].recordedAt).toBeInstanceOf(Date);

    const listed = await listIntakesFrom(A, today);
    expect(listed.find((i) => i.medicationId === id)).not.toHaveProperty("userId");

    connectedAs(A);
    expect(await cancelIntake(rows[0].id)).toEqual({ ok: true, data: null });
    expect(await prisma.medicationIntake.count({ where: { medicationId: id } })).toBe(0);
  });

  it("supprimer un traitement supprime ses prises", async () => {
    const id = await createAs(A);
    await recordIntake({ medicationId: id, date: localNow().date, time: "00:00", status: "taken" });
    expect(await deleteMedication(id)).toEqual({ ok: true, data: null });
    expect(await prisma.medicationIntake.count({ where: { medicationId: id } })).toBe(0);
  });
});

describe("archivage", () => {
  it("un traitement archivé ne génère plus de rappel ni de nouvelle prise, son historique reste", async () => {
    const id = await createAs(A);
    const now = localNow();
    const forA = async () => (await listMedications(A)).filter((m) => m.id === id);

    expect(dueReminders(await forA(), [], now)).toHaveLength(1);
    await recordIntake({ medicationId: id, date: now.date, time: "00:00", status: "taken" });

    expect(await setMedicationArchived(id, true)).toMatchObject({ ok: true, data: { archived: true } });
    expect(dueReminders(await forA(), [], now)).toEqual([]);
    expect(await recordIntake({ medicationId: id, date: now.date, time: "00:00", status: "missed" })).toMatchObject({
      ok: false,
      error: { code: "invalid_input" },
    });
    expect(await prisma.medicationIntake.findMany({ where: { medicationId: id } })).toMatchObject([{ status: "taken" }]);
  });
});
