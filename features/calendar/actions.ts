"use server";

import { headers } from "next/headers";
import { auth } from "@/features/auth/auth";
import { fail, type ActionResult } from "@/lib/action-result";
import { consumeRateLimit } from "@/lib/rate-limit";
import { runAction } from "@/lib/run-action";
import { SEIZURE_WRITE_RATE_LIMIT } from "@/features/calendar/limits";
import { prismaSeizureRepository } from "@/features/calendar/repository";
import type { SeizureInput } from "@/features/calendar/schemas";
import { createSeizure, editSeizure, removeSeizure } from "@/features/calendar/service";
import type { Seizure } from "@/features/calendar/types";

// Couche « action » : session, limite de débit et conversion des erreurs.
// La validation et les règles métier sont dans service.ts, l'accès aux données dans repository.ts.

// Identifiant de l'utilisateur de la session serveur, jamais fourni par le navigateur
async function sessionUserId(): Promise<string | null> {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user.id ?? null;
}

export async function addSeizure(input: SeizureInput): Promise<ActionResult<Seizure>> {
  return runAction("addSeizure", async () => {
    const userId = await sessionUserId();
    if (!userId) return fail("unauthenticated");
    // Chaque appel compte, même invalide : la limite s'applique avant la validation
    if (!(await consumeRateLimit(userId, "addSeizure", SEIZURE_WRITE_RATE_LIMIT))) {
      return fail("rate_limited");
    }
    return createSeizure(prismaSeizureRepository, userId, input);
  });
}

export async function updateSeizure(id: string, input: SeizureInput): Promise<ActionResult<Seizure>> {
  return runAction("updateSeizure", async () => {
    const userId = await sessionUserId();
    if (!userId) return fail("unauthenticated");
    if (!(await consumeRateLimit(userId, "updateSeizure", SEIZURE_WRITE_RATE_LIMIT))) {
      return fail("rate_limited");
    }
    return editSeizure(prismaSeizureRepository, userId, id, input);
  });
}

export async function deleteSeizure(id: string): Promise<ActionResult> {
  return runAction("deleteSeizure", async () => {
    const userId = await sessionUserId();
    if (!userId) return fail("unauthenticated");
    return removeSeizure(prismaSeizureRepository, userId, id);
  });
}
