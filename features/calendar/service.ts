import { fail, firstIssueMessage, ok, type ActionResult } from "@/lib/action-result";
import { MAX_SEIZURES_PER_USER, SEIZURE_LIMIT_MESSAGE } from "@/features/calendar/limits";
import { seizureIdSchema, seizureInputSchema, type SeizureData } from "@/features/calendar/schemas";
import type { Seizure } from "@/features/calendar/types";

// Logique métier du calendrier, indépendante de Next.js et de Prisma :
// elle reçoit l'utilisateur de la session et un dépôt, ce qui la rend testable sans base.

export type SeizureRepository = {
  countByUser(userId: string): Promise<number>;
  create(userId: string, data: SeizureData): Promise<Seizure>;
  /** Renvoie null si aucune crise ne correspond au couple id + userId. */
  updateOwned(userId: string, id: string, data: SeizureData): Promise<Seizure | null>;
  /** Renvoie false si aucune crise ne correspond au couple id + userId. */
  deleteOwned(userId: string, id: string): Promise<boolean>;
};

const NOT_FOUND_MESSAGE = "Cette crise est introuvable. Recharge la page.";

export async function createSeizure(
  repo: SeizureRepository,
  userId: string,
  input: unknown,
): Promise<ActionResult<Seizure>> {
  const parsed = seizureInputSchema.safeParse(input);
  if (!parsed.success) return fail("invalid_input", firstIssueMessage(parsed.error));

  // Plafond par utilisateur. Deux ajouts simultanés peuvent le dépasser d'une unité
  // au plus par appel concurrent, ce que la limite de débit borne.
  if ((await repo.countByUser(userId)) >= MAX_SEIZURES_PER_USER) {
    return fail("limit_reached", SEIZURE_LIMIT_MESSAGE);
  }
  return ok(await repo.create(userId, parsed.data));
}

export async function editSeizure(
  repo: SeizureRepository,
  userId: string,
  id: unknown,
  input: unknown,
): Promise<ActionResult<Seizure>> {
  const parsedId = seizureIdSchema.safeParse(id);
  if (!parsedId.success) return fail("not_found", NOT_FOUND_MESSAGE);
  const parsed = seizureInputSchema.safeParse(input);
  if (!parsed.success) return fail("invalid_input", firstIssueMessage(parsed.error));

  // Même réponse que la crise n'existe pas ou appartienne à un autre utilisateur
  const seizure = await repo.updateOwned(userId, parsedId.data, parsed.data);
  return seizure ? ok(seizure) : fail("not_found", NOT_FOUND_MESSAGE);
}

export async function removeSeizure(
  repo: SeizureRepository,
  userId: string,
  id: unknown,
): Promise<ActionResult> {
  const parsedId = seizureIdSchema.safeParse(id);
  if (!parsedId.success) return fail("not_found", NOT_FOUND_MESSAGE);

  const deleted = await repo.deleteOwned(userId, parsedId.data);
  return deleted ? ok(null) : fail("not_found", NOT_FOUND_MESSAGE);
}
