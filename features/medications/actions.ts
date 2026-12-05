"use server";

import { headers } from "next/headers";
import { auth } from "@/features/auth/auth";
import { localNow } from "@/features/appointments/time";
import { fail, type ActionResult } from "@/lib/action-result";
import { consumeRateLimit, type RateLimitRule } from "@/lib/rate-limit";
import { runAction } from "@/lib/run-action";
import { INTAKE_WRITE_RATE_LIMIT, MEDICATION_WRITE_RATE_LIMIT } from "@/features/medications/limits";
import { prismaMedicationRepository as repo } from "@/features/medications/repository";
import type { IntakeInput, MedicationInput } from "@/features/medications/schemas";
import {
  cancelMedicationIntake,
  changeMedicationArchive,
  createMedication,
  editMedication,
  recordMedicationIntake,
  removeMedication,
} from "@/features/medications/service";
import type { Medication, MedicationIntake } from "@/features/medications/types";

// Couche « action » : session, limite de débit et conversion des erreurs.
// La validation et les règles métier sont dans service.ts, l'accès aux données dans repository.ts.

/**
 * Exécute une action d'écriture pour l'utilisateur de la session serveur (jamais un
 * identifiant fourni par le navigateur), après la limite de débit propre à l'action.
 * Chaque appel compte, même invalide : la limite s'applique avant la validation.
 */
function withUser<T>(
  action: string,
  rule: RateLimitRule,
  body: (userId: string) => Promise<ActionResult<T>>,
): Promise<ActionResult<T>> {
  return runAction(action, async () => {
    const session = await auth.api.getSession({ headers: await headers() });
    const userId = session?.user.id;
    if (!userId) return fail("unauthenticated");
    if (!(await consumeRateLimit(userId, action, rule))) return fail("rate_limited");
    return body(userId);
  });
}

export async function addMedication(input: MedicationInput): Promise<ActionResult<Medication>> {
  return withUser("addMedication", MEDICATION_WRITE_RATE_LIMIT, (userId) => createMedication(repo, userId, input));
}

export async function updateMedication(id: string, input: MedicationInput): Promise<ActionResult<Medication>> {
  return withUser("updateMedication", MEDICATION_WRITE_RATE_LIMIT, (userId) =>
    editMedication(repo, userId, id, input),
  );
}

// Archiver (true) ou réactiver (false) un traitement
export async function setMedicationArchived(id: string, archived: boolean): Promise<ActionResult<Medication>> {
  return withUser("setMedicationArchived", MEDICATION_WRITE_RATE_LIMIT, (userId) =>
    changeMedicationArchive(repo, userId, id, archived),
  );
}

export async function deleteMedication(id: string): Promise<ActionResult> {
  return withUser("deleteMedication", MEDICATION_WRITE_RATE_LIMIT, (userId) => removeMedication(repo, userId, id));
}

export async function recordIntake(input: IntakeInput): Promise<ActionResult<MedicationIntake>> {
  // Date et heure de référence calculées par le serveur, dans le fuseau de l'application
  return withUser("recordIntake", INTAKE_WRITE_RATE_LIMIT, (userId) =>
    recordMedicationIntake(repo, userId, input, localNow()),
  );
}

export async function cancelIntake(id: string): Promise<ActionResult> {
  return withUser("cancelIntake", INTAKE_WRITE_RATE_LIMIT, (userId) => cancelMedicationIntake(repo, userId, id));
}
