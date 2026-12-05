import { beforeEach, describe, expect, it } from "vitest";
import { fakeMedicationInput } from "@/features/medications/fixtures";
import { MAX_INTAKES_PER_USER, MAX_MEDICATIONS_PER_USER } from "@/features/medications/limits";
import {
  cancelMedicationIntake,
  changeMedicationArchive,
  createMedication,
  editMedication,
  recordMedicationIntake,
  removeMedication,
  type MedicationRepository,
} from "@/features/medications/service";
import type { Medication, MedicationIntake } from "@/features/medications/types";

// Dépôt en mémoire : la logique métier est testée sans base de données
type MedRow = Medication & { userId: string };
type IntakeRow = MedicationIntake & { userId: string };

function memoryRepository() {
  const medications: MedRow[] = [];
  const intakes: IntakeRow[] = [];
  let next = 1;
  const strip = <T extends { userId: string }>({ userId: _userId, ...rest }: T) => {
    void _userId;
    return rest;
  };
  const owned = (userId: string, id: string) => medications.find((m) => m.id === id && m.userId === userId);
  const repo: MedicationRepository = {
    async countMedications(userId) {
      return medications.filter((m) => m.userId === userId).length;
    },
    async createMedication(userId, data) {
      const row = { id: `m${next++}`, userId, archived: false, ...data };
      medications.push(row);
      return strip(row);
    },
    async findMedicationOwned(userId, id) {
      const row = owned(userId, id);
      return row ? strip(row) : null;
    },
    async updateMedicationOwned(userId, id, data) {
      const row = owned(userId, id);
      if (!row) return null;
      Object.assign(row, data);
      return strip(row);
    },
    async setArchivedOwned(userId, id, archived) {
      const row = owned(userId, id);
      if (!row) return null;
      row.archived = archived;
      return strip(row);
    },
    async deleteMedicationOwned(userId, id) {
      const index = medications.findIndex((m) => m.id === id && m.userId === userId);
      if (index === -1) return false;
      medications.splice(index, 1);
      return true;
    },
    async countIntakes(userId) {
      return intakes.filter((i) => i.userId === userId).length;
    },
    async upsertIntake(userId, data) {
      const existing = intakes.find(
        (i) => i.medicationId === data.medicationId && i.scheduledDate === data.scheduledDate && i.scheduledTime === data.scheduledTime,
      );
      if (existing) {
        existing.status = data.status;
        return strip(existing);
      }
      const row = { id: `i${next++}`, userId, recordedAt: "2026-12-05T07:00:00.000Z", ...data };
      intakes.push(row);
      return strip(row);
    },
    async deleteIntakeOwned(userId, id) {
      const index = intakes.findIndex((i) => i.id === id && i.userId === userId);
      if (index === -1) return false;
      intakes.splice(index, 1);
      return true;
    },
  };
  return { repo, medications, intakes };
}

const valid = fakeMedicationInput();
const now = { date: "2026-12-05", time: "12:00" };

let memory: ReturnType<typeof memoryRepository>;
beforeEach(() => {
  memory = memoryRepository();
});

async function created(input: Record<string, unknown> = {}, userId = "user-a") {
  const result = await createMedication(memory.repo, userId, { ...valid, ...input });
  if (!result.ok) throw new Error(`création refusée : ${result.error.message}`);
  return result.data;
}

describe("création d'un traitement", () => {
  it("crée le traitement pour l'utilisateur de la session, données normalisées", async () => {
    const result = await createMedication(memory.repo, "user-a", { ...valid, dose: "12,50", userId: "user-b" });
    expect(result).toMatchObject({ ok: true, data: { dose: "12.5", endDate: null, archived: false } });
    expect(memory.medications[0].userId).toBe("user-a");
  });

  it("refuse une entrée invalide avec le message du champ", async () => {
    expect(await createMedication(memory.repo, "user-a", { ...valid, times: ["25:00"] })).toEqual({
      ok: false,
      error: { code: "invalid_input", message: "Horaire invalide" },
    });
    expect(memory.medications).toHaveLength(0);
  });

  it("refuse au-delà du plafond par utilisateur", async () => {
    memory.repo.countMedications = async () => MAX_MEDICATIONS_PER_USER;
    expect(await createMedication(memory.repo, "user-a", valid)).toMatchObject({ ok: false, error: { code: "limit_reached" } });
  });
});

describe("modification et archivage", () => {
  it("modifie son traitement sans toucher aux prises déjà enregistrées", async () => {
    const medication = await created();
    await recordMedicationIntake(memory.repo, "user-a", { medicationId: medication.id, date: now.date, time: "08:00", status: "taken" }, now);

    const edited = await editMedication(memory.repo, "user-a", medication.id, { ...valid, times: ["09:00"], dose: "750" });
    expect(edited).toMatchObject({ ok: true, data: { times: ["09:00"], dose: "750" } });
    expect(memory.intakes).toMatchObject([{ scheduledTime: "08:00", status: "taken" }]);
  });

  it("archive puis réactive un traitement", async () => {
    const medication = await created();
    expect(await changeMedicationArchive(memory.repo, "user-a", medication.id, true)).toMatchObject({ ok: true, data: { archived: true } });
    expect(await changeMedicationArchive(memory.repo, "user-a", medication.id, false)).toMatchObject({ ok: true, data: { archived: false } });
    expect(await changeMedicationArchive(memory.repo, "user-a", medication.id, "oui")).toMatchObject({ ok: false, error: { code: "invalid_input" } });
  });

  it("traite le traitement d'un autre utilisateur comme introuvable", async () => {
    const medication = await created();
    const notFound = { ok: false, error: { code: "not_found" } };
    expect(await editMedication(memory.repo, "user-b", medication.id, valid)).toMatchObject(notFound);
    expect(await changeMedicationArchive(memory.repo, "user-b", medication.id, true)).toMatchObject(notFound);
    expect(await removeMedication(memory.repo, "user-b", medication.id)).toMatchObject(notFound);
    expect(await recordMedicationIntake(memory.repo, "user-b", { medicationId: medication.id, date: now.date, time: "08:00", status: "taken" }, now)).toMatchObject(notFound);
    expect(memory.medications[0]).toMatchObject({ archived: false, userId: "user-a" });
  });

  it("supprime son traitement et refuse un identifiant non textuel", async () => {
    const medication = await created();
    expect(await removeMedication(memory.repo, "user-a", 42)).toMatchObject({ ok: false, error: { code: "not_found" } });
    expect(await removeMedication(memory.repo, "user-a", medication.id)).toEqual({ ok: true, data: null });
    expect(memory.medications).toHaveLength(0);
  });
});

describe("enregistrement des prises", () => {
  const intake = (medicationId: string, overrides: Record<string, unknown> = {}) => ({
    medicationId,
    date: now.date,
    time: "08:00",
    status: "taken",
    ...overrides,
  });

  it("enregistre une prise prévue puis la remplace sans doublon", async () => {
    const medication = await created();
    expect(await recordMedicationIntake(memory.repo, "user-a", intake(medication.id), now)).toMatchObject({
      ok: true,
      data: { scheduledDate: now.date, scheduledTime: "08:00", status: "taken" },
    });
    await recordMedicationIntake(memory.repo, "user-a", intake(medication.id, { status: "missed" }), now);
    expect(memory.intakes).toHaveLength(1);
    expect(memory.intakes[0]).toMatchObject({ status: "missed", userId: "user-a" });
  });

  it("refuse une prise non prévue, future ou trop ancienne", async () => {
    const medication = await created();
    const refused = (overrides: Record<string, unknown>) =>
      recordMedicationIntake(memory.repo, "user-a", intake(medication.id, overrides), now);
    expect(await refused({ time: "09:00" })).toMatchObject({ ok: false, error: { message: "Aucune prise n'est prévue à cette date et à cet horaire." } });
    expect(await refused({ date: "2026-10-31" })).toMatchObject({ ok: false, error: { code: "invalid_input" } });
    expect(await refused({ date: "2026-12-06" })).toMatchObject({ ok: false, error: { message: "Une prise future ne peut pas encore être renseignée." } });
    expect(await refused({ date: "2026-11-27" })).toMatchObject({ ok: false, error: { message: /7 derniers jours/ } });
    expect((await refused({ date: "2026-11-28" })).ok).toBe(true);
    expect(await refused({ date: undefined })).toMatchObject({ ok: false, error: { message: "Prise prévue invalide" } });
  });

  it("refuse une prise pour un traitement archivé", async () => {
    const medication = await created();
    await changeMedicationArchive(memory.repo, "user-a", medication.id, true);
    expect(await recordMedicationIntake(memory.repo, "user-a", intake(medication.id), now)).toMatchObject({
      ok: false,
      error: { code: "invalid_input", message: /archivé/ },
    });
  });

  it("« si besoin » : prise datée par le serveur, jamais oubliée", async () => {
    const medication = await created({ frequency: "as_needed", times: [] });
    expect(await recordMedicationIntake(memory.repo, "user-a", { medicationId: medication.id, date: "2026-12-01", time: "03:00", status: "taken" }, now)).toMatchObject({
      ok: true,
      data: { scheduledDate: "2026-12-05", scheduledTime: "12:00" },
    });
    expect(await recordMedicationIntake(memory.repo, "user-a", { medicationId: medication.id, status: "missed" }, now)).toMatchObject({
      ok: false,
      error: { code: "invalid_input" },
    });
  });

  it("refuse au-delà du plafond de prises", async () => {
    const medication = await created();
    memory.repo.countIntakes = async () => MAX_INTAKES_PER_USER;
    expect(await recordMedicationIntake(memory.repo, "user-a", intake(medication.id), now)).toMatchObject({ ok: false, error: { code: "limit_reached" } });
  });

  it("annule sa prise, mais pas celle d'un autre utilisateur", async () => {
    const medication = await created();
    const result = await recordMedicationIntake(memory.repo, "user-a", intake(medication.id), now);
    if (!result.ok) throw new Error("prise refusée");
    expect(await cancelMedicationIntake(memory.repo, "user-b", result.data.id)).toMatchObject({ ok: false, error: { code: "not_found" } });
    expect(await cancelMedicationIntake(memory.repo, "user-a", result.data.id)).toEqual({ ok: true, data: null });
    expect(memory.intakes).toHaveLength(0);
  });
});
