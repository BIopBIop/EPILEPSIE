// app/calendrier/actions.ts
"use server";

import { headers } from "next/headers";
import { auth } from "@/features/auth/auth";
import { prisma } from "@/lib/prisma";
import { SEIZURE_TYPES, SEIZURE_TRIGGERS } from "@/features/calendar/options";
import type { SeizureActionResult } from "@/features/calendar/types";
import { assertValidSeizureDate } from "@/features/calendar/validate-date";
import {
  MAX_SEIZURES_PER_USER,
  SEIZURE_LIMIT_MESSAGE,
  SEIZURE_WRITE_RATE_LIMIT,
} from "@/features/calendar/limits";
import { consumeRateLimit, RATE_LIMIT_MESSAGE } from "@/lib/rate-limit";

type SeizureInput = {
  date: string;
  time: string;
  type: string;
  duration: string;
  trigger: string;
};

const SEIZURE_SELECT = {
  id: true,
  date: true,
  time: true,
  type: true,
  duration: true,
  trigger: true,
} as const;

// Vérifie la session côté serveur et renvoie l'id de l'utilisateur
async function requireUserId() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) throw new Error("Non connecté");
  return session.user.id;
}

// Valide et normalise les champs reçus du navigateur (ajout et modification)
function validateInput(input: SeizureInput): SeizureInput {
  assertValidSeizureDate(input.date);
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(input.time)) throw new Error("Heure invalide");
  if (!SEIZURE_TYPES.includes(input.type)) throw new Error("Type invalide");
  if (!SEIZURE_TRIGGERS.includes(input.trigger)) throw new Error("Déclencheur invalide");

  return {
    date: input.date,
    time: input.time,
    type: input.type,
    trigger: input.trigger,
    duration: input.duration.trim().slice(0, 50) || "Non précisée",
  };
}

export async function addSeizure(input: SeizureInput): Promise<SeizureActionResult> {
  const userId = await requireUserId();
  // Chaque appel compte, même invalide : la limite s'applique avant la validation
  if (!(await consumeRateLimit(userId, "addSeizure", SEIZURE_WRITE_RATE_LIMIT))) {
    return { ok: false, error: RATE_LIMIT_MESSAGE };
  }
  const data = validateInput(input);

  // Plafond par utilisateur. Deux ajouts simultanés peuvent le dépasser d'une unité
  // au plus par appel concurrent, ce que la limite de débit borne.
  const count = await prisma.seizure.count({ where: { userId } });
  if (count >= MAX_SEIZURES_PER_USER) return { ok: false, error: SEIZURE_LIMIT_MESSAGE };

  const seizure = await prisma.seizure.create({
    data: { userId, ...data },
    select: SEIZURE_SELECT,
  });
  return { ok: true, seizure };
}

export async function updateSeizure(id: string, input: SeizureInput): Promise<SeizureActionResult> {
  const userId = await requireUserId();
  if (!(await consumeRateLimit(userId, "updateSeizure", SEIZURE_WRITE_RATE_LIMIT))) {
    return { ok: false, error: RATE_LIMIT_MESSAGE };
  }
  const data = validateInput(input);

  // Le filtre sur userId garantit qu'on ne peut modifier que ses propres crises.
  // Prisma lève une erreur si aucune crise ne correspond à ce couple id + userId.
  const seizure = await prisma.seizure.update({
    where: { id, userId },
    data,
    select: SEIZURE_SELECT,
  });
  return { ok: true, seizure };
}

export async function deleteSeizure(id: string) {
  const userId = await requireUserId();

  // Le filtre sur userId garantit qu'on ne peut supprimer que ses propres crises
  await prisma.seizure.deleteMany({ where: { id, userId } });
}