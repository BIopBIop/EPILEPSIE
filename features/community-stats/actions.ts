"use server";

import { headers } from "next/headers";
import { auth } from "@/features/auth/auth";
import { fail, firstIssueMessage, ok, type ActionResult } from "@/lib/action-result";
import { consumeRateLimit } from "@/lib/rate-limit";
import { runAction } from "@/lib/run-action";
import { STATS_CONSENT_RATE_LIMIT } from "@/features/community-stats/limits";
import { saveStatsConsent } from "@/features/community-stats/repository";
import { statsConsentSchema } from "@/features/community-stats/schemas";

export type SavedStatsConsent = { consented: boolean; birthYear: number | null };

/**
 * Enregistre le choix de participation aux statistiques globales de l'utilisateur de la
 * session (jamais un identifiant venant du navigateur). Un retrait efface l'année de
 * naissance et s'applique au calcul suivant.
 */
export async function saveMyStatsConsent(input: unknown): Promise<ActionResult<SavedStatsConsent>> {
  return runAction("saveMyStatsConsent", async () => {
    const session = await auth.api.getSession({ headers: await headers() });
    const userId = session?.user.id;
    if (!userId) return fail("unauthenticated");
    if (!(await consumeRateLimit(userId, "saveMyStatsConsent", STATS_CONSENT_RATE_LIMIT))) {
      return fail("rate_limited");
    }

    const parsed = statsConsentSchema(new Date().getUTCFullYear()).safeParse(input);
    if (!parsed.success) return fail("invalid_input", firstIssueMessage(parsed.error));

    const { consented, birthYear } = parsed.data;
    await saveStatsConsent(userId, consented, birthYear);
    return ok({ consented, birthYear: consented ? birthYear : null });
  });
}
