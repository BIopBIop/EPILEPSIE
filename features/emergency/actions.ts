"use server";

import { headers } from "next/headers";
import { auth } from "@/features/auth/auth";
import { fail, type ActionResult } from "@/lib/action-result";
import { consumeRateLimit } from "@/lib/rate-limit";
import { runAction } from "@/lib/run-action";
import { EMERGENCY_CARD_RATE_LIMIT } from "@/features/emergency/limits";
import { prismaEmergencyCardRepository } from "@/features/emergency/repository";
import { saveCard } from "@/features/emergency/service";
import type { EmergencyCardData } from "@/features/emergency/types";

// Couche « action » : session, limite de débit et conversion des erreurs.
// La validation est dans service.ts (schéma Zod), l'accès aux données dans repository.ts.
export async function saveEmergencyCard(input: EmergencyCardData): Promise<ActionResult> {
  return runAction("saveEmergencyCard", async () => {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return fail("unauthenticated");
    const userId = session.user.id;

    if (!(await consumeRateLimit(userId, "saveEmergencyCard", EMERGENCY_CARD_RATE_LIMIT))) {
      return fail("rate_limited");
    }
    return saveCard(prismaEmergencyCardRepository, userId, input);
  });
}
