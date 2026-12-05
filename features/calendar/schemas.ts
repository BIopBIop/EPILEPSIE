import { z } from "zod";
import { isValidTimeZone, zonedDateTimeToInstant } from "@/lib/time-zone";
import { MAX_DURATION_SECONDS } from "@/features/calendar/duration";
import { normalizeTriggers, SEIZURE_TRIGGERS, SEIZURE_TYPES } from "@/features/calendar/options";
import { isValidDateKey, isWithinFutureLimit } from "@/features/calendar/validate-date";

// Schémas partagés par le formulaire du calendrier (contrôle immédiat) et par les
// Server Actions (contrôle de référence). Aucune dépendance serveur : importable partout.

const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

// Longueur maximale des notes, comme la colonne "Seizure"."notes" (VARCHAR(500))
export const MAX_NOTES_LENGTH = 500;

// Le navigateur envoie la date et l'heure locales, avec le fuseau dans lequel elles ont été
// saisies ; le serveur en déduit l'instant de la crise (occurredAt).
// Les champs inconnus (userId injecté, ancien texte `duration`, etc.) sont retirés par z.object.
export const seizureInputSchema = z
  .object({
    date: z
      .string({ error: "Date invalide" })
      .refine(isValidDateKey, "Date invalide")
      // Évaluée à chaque validation : la date du jour n'est jamais figée au chargement
      .refine((key) => isWithinFutureLimit(key), "Date trop éloignée dans le futur"),
    time: z.string({ error: "Heure invalide" }).regex(TIME_REGEX, "Heure invalide"),
    timeZone: z
      .string({ error: "Fuseau horaire invalide" })
      .refine(isValidTimeZone, "Fuseau horaire invalide"),
    // Code stable (« ABSENCE »), jamais le libellé affiché
    type: z.enum(SEIZURE_TYPES, { error: "Type invalide" }),
    // Durée en secondes : nombre entier de 1 s à 24 h, ou null si non précisée.
    // Pas de conversion : une chaîne (« 30 », « 30 sec ») est refusée.
    durationSeconds: z
      .number({ error: "Durée invalide" })
      .int("Durée invalide")
      .min(1, "Durée : au moins 1 seconde")
      .max(MAX_DURATION_SECONDS, "Durée trop longue (24 h maximum)")
      .nullable(),
    // Liste de codes, vide si aucun déclencheur n'est identifié
    triggers: z
      .array(z.enum(SEIZURE_TRIGGERS, { error: "Déclencheur invalide" }), {
        error: "Déclencheur invalide",
      })
      .max(20, "Déclencheur invalide"),
    // Notes libres, facultatives : espaces retirés, texte vide enregistré comme null
    notes: z
      .string({ error: "Notes invalides" })
      .trim()
      .max(MAX_NOTES_LENGTH, `Notes trop longues (${MAX_NOTES_LENGTH} caractères maximum)`)
      .nullish(),
  })
  .transform(({ date, time, timeZone, type, durationSeconds, triggers, notes }) => ({
    occurredAt: zonedDateTimeToInstant(date, time, timeZone),
    timeZone,
    type,
    durationSeconds,
    triggers: normalizeTriggers(triggers),
    notes: notes ? notes : null,
  }));

// Entrée envoyée par le formulaire, données normalisées après validation
export type SeizureInput = z.input<typeof seizureInputSchema>;
export type SeizureData = z.output<typeof seizureInputSchema>;

// Identifiant d'une crise (cuid généré par Prisma)
export const seizureIdSchema = z
  .string({ error: "Crise introuvable" })
  .min(1, "Crise introuvable")
  .max(64, "Crise introuvable");
