import type { LocalNow } from "@/features/appointments/types";
import { fail, firstIssueMessage, ok, type ActionResult } from "@/lib/action-result";
import {
  INTAKE_LIMIT_MESSAGE,
  INTAKE_RECORD_WINDOW_DAYS,
  MAX_INTAKES_PER_USER,
  MAX_MEDICATIONS_PER_USER,
  MEDICATION_LIMIT_MESSAGE,
} from "@/features/medications/limits";
import { addDays, isScheduledOn, isWithinPeriod } from "@/features/medications/schedule";
import {
  intakeInputSchema,
  medicationInputSchema,
  recordIdSchema,
  type MedicationData,
} from "@/features/medications/schemas";
import type { IntakeStatus, Medication, MedicationIntake } from "@/features/medications/types";

// Logique métier des traitements, indépendante de Next.js et de Prisma :
// elle reçoit l'utilisateur de la session, l'instant de référence et un dépôt,
// ce qui la rend testable sans base. Elle n'impose ni ne propose jamais de changement
// de traitement : elle enregistre seulement ce que l'utilisateur saisit.

export type IntakeData = {
  medicationId: string;
  scheduledDate: string;
  scheduledTime: string;
  status: IntakeStatus;
};

export type MedicationRepository = {
  countMedications(userId: string): Promise<number>;
  createMedication(userId: string, data: MedicationData): Promise<Medication>;
  /** Les méthodes « Owned » renvoient null / false si aucun traitement ne correspond au couple id + userId. */
  findMedicationOwned(userId: string, id: string): Promise<Medication | null>;
  updateMedicationOwned(userId: string, id: string, data: MedicationData): Promise<Medication | null>;
  setArchivedOwned(userId: string, id: string, archived: boolean): Promise<Medication | null>;
  deleteMedicationOwned(userId: string, id: string): Promise<boolean>;
  countIntakes(userId: string): Promise<number>;
  /** Crée la prise ou remplace le statut de la même prise prévue (pas de doublon). */
  upsertIntake(userId: string, data: IntakeData): Promise<MedicationIntake>;
  deleteIntakeOwned(userId: string, id: string): Promise<boolean>;
};

const MEDICATION_NOT_FOUND = "Ce traitement est introuvable. Recharge la page.";
const INTAKE_NOT_FOUND = "Cette prise est introuvable. Recharge la page.";

export async function createMedication(
  repo: MedicationRepository,
  userId: string,
  input: unknown,
): Promise<ActionResult<Medication>> {
  const parsed = medicationInputSchema.safeParse(input);
  if (!parsed.success) return fail("invalid_input", firstIssueMessage(parsed.error));

  // Plafond par utilisateur, borné en cas d'appels concurrents par la limite de débit
  if ((await repo.countMedications(userId)) >= MAX_MEDICATIONS_PER_USER) {
    return fail("limit_reached", MEDICATION_LIMIT_MESSAGE);
  }
  return ok(await repo.createMedication(userId, parsed.data));
}

export async function editMedication(
  repo: MedicationRepository,
  userId: string,
  id: unknown,
  input: unknown,
): Promise<ActionResult<Medication>> {
  const parsedId = recordIdSchema.safeParse(id);
  if (!parsedId.success) return fail("not_found", MEDICATION_NOT_FOUND);
  const parsed = medicationInputSchema.safeParse(input);
  if (!parsed.success) return fail("invalid_input", firstIssueMessage(parsed.error));

  // Même réponse que le traitement n'existe pas ou appartienne à un autre utilisateur.
  // Les prises déjà enregistrées sont conservées telles quelles.
  const medication = await repo.updateMedicationOwned(userId, parsedId.data, parsed.data);
  return medication ? ok(medication) : fail("not_found", MEDICATION_NOT_FOUND);
}

export async function changeMedicationArchive(
  repo: MedicationRepository,
  userId: string,
  id: unknown,
  archived: unknown,
): Promise<ActionResult<Medication>> {
  const parsedId = recordIdSchema.safeParse(id);
  if (!parsedId.success) return fail("not_found", MEDICATION_NOT_FOUND);
  if (typeof archived !== "boolean") return fail("invalid_input");

  const medication = await repo.setArchivedOwned(userId, parsedId.data, archived);
  return medication ? ok(medication) : fail("not_found", MEDICATION_NOT_FOUND);
}

export async function removeMedication(
  repo: MedicationRepository,
  userId: string,
  id: unknown,
): Promise<ActionResult> {
  const parsedId = recordIdSchema.safeParse(id);
  if (!parsedId.success) return fail("not_found", MEDICATION_NOT_FOUND);

  // Les prises du traitement sont supprimées en cascade (base de données)
  const deleted = await repo.deleteMedicationOwned(userId, parsedId.data);
  return deleted ? ok(null) : fail("not_found", MEDICATION_NOT_FOUND);
}

/**
 * Enregistre une prise effectuée ou oubliée.
 *
 * - traitement à horaires : la prise doit être prévue ce jour-là à cet horaire, entre
 *   INTAKE_RECORD_WINDOW_DAYS jours avant aujourd'hui et aujourd'hui ;
 * - traitement « si besoin » : seule une prise effectuée est acceptée, datée de `now`.
 *
 * Un second enregistrement de la même prise remplace le premier (pas de doublon).
 */
export async function recordMedicationIntake(
  repo: MedicationRepository,
  userId: string,
  input: unknown,
  now: LocalNow,
): Promise<ActionResult<MedicationIntake>> {
  const parsed = intakeInputSchema.safeParse(input);
  if (!parsed.success) return fail("invalid_input", firstIssueMessage(parsed.error));
  const { medicationId, status } = parsed.data;

  const medication = await repo.findMedicationOwned(userId, medicationId);
  if (!medication) return fail("not_found", MEDICATION_NOT_FOUND);
  if (medication.archived) {
    return fail("invalid_input", "Ce traitement est archivé : réactive-le pour enregistrer une prise.");
  }

  let date: string;
  let time: string;
  if (medication.frequency === "as_needed") {
    if (status !== "taken") return fail("invalid_input", "Une prise « si besoin » ne peut pas être oubliée.");
    if (!isWithinPeriod(medication, now.date)) {
      return fail("invalid_input", "Ce traitement n'est pas en cours aujourd'hui.");
    }
    ({ date, time } = now);
  } else {
    if (!parsed.data.date || !parsed.data.time) return fail("invalid_input", "Prise prévue invalide");
    ({ date, time } = { date: parsed.data.date, time: parsed.data.time });
    if (date > now.date) return fail("invalid_input", "Une prise future ne peut pas encore être renseignée.");
    if (date < addDays(now.date, -INTAKE_RECORD_WINDOW_DAYS)) {
      return fail("invalid_input", `Seules les prises des ${INTAKE_RECORD_WINDOW_DAYS} derniers jours peuvent être renseignées.`);
    }
    if (!isScheduledOn(medication, date) || !medication.times.includes(time)) {
      return fail("invalid_input", "Aucune prise n'est prévue à cette date et à cet horaire.");
    }
  }

  if ((await repo.countIntakes(userId)) >= MAX_INTAKES_PER_USER) {
    return fail("limit_reached", INTAKE_LIMIT_MESSAGE);
  }
  return ok(await repo.upsertIntake(userId, { medicationId, scheduledDate: date, scheduledTime: time, status }));
}

export async function cancelMedicationIntake(
  repo: MedicationRepository,
  userId: string,
  id: unknown,
): Promise<ActionResult> {
  const parsedId = recordIdSchema.safeParse(id);
  if (!parsedId.success) return fail("not_found", INTAKE_NOT_FOUND);

  const deleted = await repo.deleteIntakeOwned(userId, parsedId.data);
  return deleted ? ok(null) : fail("not_found", INTAKE_NOT_FOUND);
}
