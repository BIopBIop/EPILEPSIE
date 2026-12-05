"use server";

import { headers } from "next/headers";
import { auth } from "@/features/auth/auth";
import { fail, type ActionResult } from "@/lib/action-result";
import { consumeRateLimit } from "@/lib/rate-limit";
import { runAction } from "@/lib/run-action";
import { APPOINTMENT_WRITE_RATE_LIMIT } from "@/features/appointments/limits";
import { prismaAppointmentRepository } from "@/features/appointments/repository";
import type { AppointmentInput } from "@/features/appointments/schemas";
import {
  createAppointment,
  editAppointment,
  removeAppointment,
} from "@/features/appointments/service";
import type { Appointment } from "@/features/appointments/types";

// Couche « action » : session, limite de débit et conversion des erreurs.
// La validation et les règles métier sont dans service.ts, l'accès aux données dans repository.ts.

// Identifiant de l'utilisateur de la session serveur, jamais fourni par le navigateur
async function sessionUserId(): Promise<string | null> {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user.id ?? null;
}

export async function addAppointment(input: AppointmentInput): Promise<ActionResult<Appointment>> {
  return runAction("addAppointment", async () => {
    const userId = await sessionUserId();
    if (!userId) return fail("unauthenticated");
    // Chaque appel compte, même invalide : la limite s'applique avant la validation
    if (!(await consumeRateLimit(userId, "addAppointment", APPOINTMENT_WRITE_RATE_LIMIT))) {
      return fail("rate_limited");
    }
    return createAppointment(prismaAppointmentRepository, userId, input);
  });
}

export async function updateAppointment(
  id: string,
  input: AppointmentInput,
): Promise<ActionResult<Appointment>> {
  return runAction("updateAppointment", async () => {
    const userId = await sessionUserId();
    if (!userId) return fail("unauthenticated");
    if (!(await consumeRateLimit(userId, "updateAppointment", APPOINTMENT_WRITE_RATE_LIMIT))) {
      return fail("rate_limited");
    }
    return editAppointment(prismaAppointmentRepository, userId, id, input);
  });
}

export async function deleteAppointment(id: string): Promise<ActionResult> {
  return runAction("deleteAppointment", async () => {
    const userId = await sessionUserId();
    if (!userId) return fail("unauthenticated");
    if (!(await consumeRateLimit(userId, "deleteAppointment", APPOINTMENT_WRITE_RATE_LIMIT))) {
      return fail("rate_limited");
    }
    return removeAppointment(prismaAppointmentRepository, userId, id);
  });
}
