import { z } from "zod";
import { formatSeconds, MAX_DURATION_SECONDS } from "@/features/calendar/duration";
import { SEIZURE_TRIGGERS, SEIZURE_TYPES } from "@/features/calendar/options";
import { isValidDateKey, isWithinFutureLimit } from "@/features/calendar/validate-date";

// Schémas partagés par le formulaire du calendrier (contrôle immédiat) et par les
// Server Actions (contrôle de référence). Aucune dépendance serveur : importable partout.

// Texte affiché quand la durée n'est pas renseignée
export const DEFAULT_DURATION = "Non précisée";

const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

// Les champs inconnus (userId injecté, texte `duration` envoyé par le navigateur, etc.)
// sont retirés par z.object : le texte affiché est toujours généré à partir des secondes.
export const seizureInputSchema = z
  .object({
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
    // Durée en secondes : nombre entier de 1 s à 24 h, ou null si non précisée.
    // Pas de conversion : une chaîne (« 30 », « 30 sec ») est refusée.
    durationSeconds: z
      .number({ error: "Durée invalide" })
      .int("Durée invalide")
      .min(1, "Durée : au moins 1 seconde")
      .max(MAX_DURATION_SECONDS, "Durée trop longue (24 h maximum)")
      .nullable(),
  })
  // Texte affiché (« 1 min 30 s », « Non précisée »), généré par le serveur
  .transform((data) => ({
    ...data,
    duration: data.durationSeconds === null ? DEFAULT_DURATION : formatSeconds(data.durationSeconds),
  }));

// Entrée envoyée par le formulaire, données normalisées après validation
export type SeizureInput = z.input<typeof seizureInputSchema>;
export type SeizureData = z.output<typeof seizureInputSchema>;

// Identifiant d'une crise (cuid généré par Prisma)
export const seizureIdSchema = z
  .string({ error: "Crise introuvable" })
  .min(1, "Crise introuvable")
  .max(64, "Crise introuvable");
