import { prisma } from "@/lib/prisma";
import type { MedicationRepository } from "@/features/medications/service";
import type { IntakeStatus, Medication, MedicationIntake } from "@/features/medications/types";

// Accès aux données des traitements. Chaque requête est filtrée par l'utilisateur
// de la session : un traitement ou une prise d'un autre utilisateur est traité comme inexistant.

const MEDICATION_SELECT = {
  id: true,
  name: true,
  dose: true,
  doseUnit: true,
  frequency: true,
  weekDays: true,
  times: true,
  startDate: true,
  endDate: true,
  instructions: true,
  remindersEnabled: true,
  reminderMinutesBefore: true,
  archivedAt: true,
} as const;

const INTAKE_SELECT = {
  id: true,
  medicationId: true,
  scheduledDate: true,
  scheduledTime: true,
  status: true,
  recordedAt: true,
} as const;

type MedicationRow = Omit<Medication, "archived"> & { archivedAt: Date | null };
type IntakeRow = Omit<MedicationIntake, "status" | "recordedAt"> & { status: string; recordedAt: Date };

// Ligne Prisma -> objet transmis au navigateur (sans userId ni date technique)
function toMedication({ archivedAt, ...rest }: MedicationRow): Medication {
  return { ...rest, archived: archivedAt !== null };
}

function toIntake(row: IntakeRow): MedicationIntake {
  return { ...row, status: row.status as IntakeStatus, recordedAt: row.recordedAt.toISOString() };
}

// Code Prisma « enregistrement introuvable » levé par update quand le filtre ne correspond à rien
function isRecordNotFound(error: unknown): boolean {
  return (error as { code?: unknown } | null)?.code === "P2025";
}

async function updateOrNull(promise: Promise<MedicationRow>): Promise<Medication | null> {
  try {
    return toMedication(await promise);
  } catch (error) {
    if (isRecordNotFound(error)) return null;
    throw error;
  }
}

export const prismaMedicationRepository: MedicationRepository = {
  countMedications(userId) {
    return prisma.medication.count({ where: { userId } });
  },

  async createMedication(userId, data) {
    return toMedication(
      await prisma.medication.create({ data: { userId, ...data }, select: MEDICATION_SELECT }),
    );
  },

  async findMedicationOwned(userId, id) {
    const row = await prisma.medication.findFirst({ where: { id, userId }, select: MEDICATION_SELECT });
    return row ? toMedication(row) : null;
  },

  updateMedicationOwned(userId, id, data) {
    return updateOrNull(prisma.medication.update({ where: { id, userId }, data, select: MEDICATION_SELECT }));
  },

  setArchivedOwned(userId, id, archived) {
    return updateOrNull(
      prisma.medication.update({
        where: { id, userId },
        data: { archivedAt: archived ? new Date() : null },
        select: MEDICATION_SELECT,
      }),
    );
  },

  async deleteMedicationOwned(userId, id) {
    const { count } = await prisma.medication.deleteMany({ where: { id, userId } });
    return count > 0;
  },

  countIntakes(userId) {
    return prisma.medicationIntake.count({ where: { userId } });
  },

  async upsertIntake(userId, { medicationId, scheduledDate, scheduledTime, status }) {
    // Le traitement a déjà été vérifié comme appartenant à userId par le service
    const row = await prisma.medicationIntake.upsert({
      where: { medicationId_scheduledDate_scheduledTime: { medicationId, scheduledDate, scheduledTime } },
      create: { userId, medicationId, scheduledDate, scheduledTime, status },
      update: { status, recordedAt: new Date() },
      select: INTAKE_SELECT,
    });
    return toIntake(row);
  },

  async deleteIntakeOwned(userId, id) {
    const { count } = await prisma.medicationIntake.deleteMany({ where: { id, userId } });
    return count > 0;
  },
};

// Traitements de l'utilisateur (actifs et archivés), par ordre alphabétique
export async function listMedications(userId: string): Promise<Medication[]> {
  const rows = await prisma.medication.findMany({
    where: { userId },
    select: MEDICATION_SELECT,
    orderBy: [{ name: "asc" }, { createdAt: "asc" }],
  });
  return rows.map(toMedication);
}

// Prises de l'utilisateur à partir d'une date (AAAA-MM-JJ), des plus récentes aux plus anciennes
export async function listIntakesFrom(userId: string, fromDate: string): Promise<MedicationIntake[]> {
  const rows = await prisma.medicationIntake.findMany({
    where: { userId, scheduledDate: { gte: fromDate } },
    select: INTAKE_SELECT,
    orderBy: [{ scheduledDate: "desc" }, { scheduledTime: "desc" }],
  });
  return rows.map(toIntake);
}

// Toutes les prises de l'utilisateur, pour l'export des données du compte
export async function listAllIntakes(userId: string): Promise<MedicationIntake[]> {
  return listIntakesFrom(userId, "0000-01-01");
}
