import { fail, firstIssueMessage, ok, type ActionResult } from "@/lib/action-result";
import { emergencyCardSchema } from "@/features/emergency/schemas";
import type { EmergencyCardData } from "@/features/emergency/types";

// Logique métier de la fiche d'urgence, indépendante de Next.js et de Prisma :
// elle reçoit l'utilisateur de la session et un dépôt, ce qui la rend testable sans base.

export type EmergencyCardRepository = {
  /** Crée ou remplace la fiche de l'utilisateur. */
  save(userId: string, data: EmergencyCardData): Promise<void>;
};

export async function saveCard(
  repo: EmergencyCardRepository,
  userId: string,
  input: unknown,
): Promise<ActionResult> {
  const parsed = emergencyCardSchema.safeParse(input);
  if (!parsed.success) return fail("invalid_input", firstIssueMessage(parsed.error));

  await repo.save(userId, parsed.data);
  return ok(null);
}
