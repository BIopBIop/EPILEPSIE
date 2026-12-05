import { fail, firstIssueMessage, ok, type ActionResult } from "@/lib/action-result";
import {
  APPOINTMENT_LIMIT_MESSAGE,
  MAX_APPOINTMENTS_PER_USER,
} from "@/features/appointments/limits";
import {
  appointmentIdSchema,
  appointmentInputSchema,
  type AppointmentData,
} from "@/features/appointments/schemas";
import type { Appointment } from "@/features/appointments/types";

// Logique métier des rendez-vous, indépendante de Next.js et de Prisma :
// elle reçoit l'utilisateur de la session et un dépôt, ce qui la rend testable sans base.

export type AppointmentRepository = {
  countByUser(userId: string): Promise<number>;
  create(userId: string, data: AppointmentData): Promise<Appointment>;
  /** Renvoie null si aucun rendez-vous ne correspond au couple id + userId. */
  updateOwned(userId: string, id: string, data: AppointmentData): Promise<Appointment | null>;
  /** Renvoie false si aucun rendez-vous ne correspond au couple id + userId. */
  deleteOwned(userId: string, id: string): Promise<boolean>;
};

const NOT_FOUND_MESSAGE = "Ce rendez-vous est introuvable. Recharge la page.";

export async function createAppointment(
  repo: AppointmentRepository,
  userId: string,
  input: unknown,
): Promise<ActionResult<Appointment>> {
  const parsed = appointmentInputSchema.safeParse(input);
  if (!parsed.success) return fail("invalid_input", firstIssueMessage(parsed.error));

  // Plafond par utilisateur, borné en cas d'appels concurrents par la limite de débit
  if ((await repo.countByUser(userId)) >= MAX_APPOINTMENTS_PER_USER) {
    return fail("limit_reached", APPOINTMENT_LIMIT_MESSAGE);
  }
  return ok(await repo.create(userId, parsed.data));
}

export async function editAppointment(
  repo: AppointmentRepository,
  userId: string,
  id: unknown,
  input: unknown,
): Promise<ActionResult<Appointment>> {
  const parsedId = appointmentIdSchema.safeParse(id);
  if (!parsedId.success) return fail("not_found", NOT_FOUND_MESSAGE);
  const parsed = appointmentInputSchema.safeParse(input);
  if (!parsed.success) return fail("invalid_input", firstIssueMessage(parsed.error));

  // Même réponse que le rendez-vous n'existe pas ou appartienne à un autre utilisateur
  const appointment = await repo.updateOwned(userId, parsedId.data, parsed.data);
  return appointment ? ok(appointment) : fail("not_found", NOT_FOUND_MESSAGE);
}

export async function removeAppointment(
  repo: AppointmentRepository,
  userId: string,
  id: unknown,
): Promise<ActionResult> {
  const parsedId = appointmentIdSchema.safeParse(id);
  if (!parsedId.success) return fail("not_found", NOT_FOUND_MESSAGE);

  const deleted = await repo.deleteOwned(userId, parsedId.data);
  return deleted ? ok(null) : fail("not_found", NOT_FOUND_MESSAGE);
}
