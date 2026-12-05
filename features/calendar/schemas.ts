import { z } from "zod";
import { SEIZURE_TRIGGERS, SEIZURE_TYPES } from "@/features/calendar/options";
import { isValidDateKey, isWithinFutureLimit } from "@/features/calendar/validate-date";

// Schémas partagés par le formulaire du calendrier (contrôle immédiat) et par les
// Server Actions (contrôle de référence). Aucune dépendance serveur : importable partout.

export const DURATION_MAX_LENGTH = 50;
export const DEFAULT_DURATION = "Non précisée";

const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

// Les champs inconnus (userId injecté, etc.) sont retirés par z.object.
export const seizureInputSchema = z.object({
  date: z
    .string({ error: "Date invalide" })
    .refine(isValidDateKey, "Date invalide")
    // Évaluée à chaque validation : la date du jour n'est jamais figée au chargement
    .refine((key) => isWithinFutureLimit(key), "Date trop éloignée dans le futur"),
  time: z.string({ error: "Heure invalide" }).regex(TIME_REGEX, "Heure invalide"),
  type: z
    .string({ error: "Type invalide" })
    .refine((value) => SEIZURE_TYPES.includes(value), "Type invalide"),
  trigger: z
    .string({ error: "Déclencheur invalide" })
    .refine((value) => SEIZURE_TRIGGERS.includes(value), "Déclencheur invalide"),
  // Durée libre : tronquée plutôt que refusée, valeur par défaut si vide
  duration: z
    .string({ error: "Durée invalide" })
    .transform((value) => value.trim().slice(0, DURATION_MAX_LENGTH) || DEFAULT_DURATION),
});

// Entrée envoyée par le formulaire, données normalisées après validation
export type SeizureInput = z.input<typeof seizureInputSchema>;
export type SeizureData = z.output<typeof seizureInputSchema>;

// Identifiant d'une crise (cuid généré par Prisma)
export const seizureIdSchema = z
  .string({ error: "Crise introuvable" })
  .min(1, "Crise introuvable")
  .max(64, "Crise introuvable");
