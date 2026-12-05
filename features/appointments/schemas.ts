import { z } from "zod";
import { APPOINTMENT_TYPES, REMINDER_VALUES } from "@/features/appointments/options";
import { isValidDateKey } from "@/features/calendar/validate-date";

// Schémas partagés par le formulaire (contrôle immédiat) et par les Server Actions
// (contrôle de référence). Aucune dépendance serveur : importable partout.

export const APPOINTMENT_TEXT_LIMITS = {
  professional: 120,
  address: 200,
  description: 500,
  notes: 2000,
  questions: 2000,
  observations: 2000,
} as const;

// Un rendez-vous peut être programmé jusqu'à 5 ans à l'avance
const MAX_YEARS_AHEAD = 5;

const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

// Vrai si la date n'est pas plus de MAX_YEARS_AHEAD ans dans le futur
export function isWithinYearsAhead(key: string, now = new Date()): boolean {
  const limit = `${now.getUTCFullYear() + MAX_YEARS_AHEAD}-12-31`;
  return key <= limit;
}

function text(label: string, max: number) {
  return z
    .string({ error: `${label} : texte invalide.` })
    .trim()
    .max(max, `${label} : ${max} caractères au maximum.`);
}

// Les champs inconnus (userId injecté, etc.) sont retirés par z.object.
export const appointmentInputSchema = z.object({
  date: z
    .string({ error: "Date invalide" })
    .refine(isValidDateKey, "Date invalide")
    // Évaluée à chaque validation : la date du jour n'est jamais figée au chargement
    .refine((key) => isWithinYearsAhead(key), "Date trop éloignée dans le futur"),
  time: z.string({ error: "Heure invalide" }).regex(TIME_REGEX, "Heure invalide"),
  type: z
    .string({ error: "Type de rendez-vous invalide" })
    .refine((value) => APPOINTMENT_TYPES.includes(value), "Type de rendez-vous invalide"),
  professional: text("Professionnel ou établissement", APPOINTMENT_TEXT_LIMITS.professional),
  address: text("Adresse", APPOINTMENT_TEXT_LIMITS.address),
  description: text("Description", APPOINTMENT_TEXT_LIMITS.description),
  notes: text("Notes personnelles", APPOINTMENT_TEXT_LIMITS.notes),
  questions: text("Questions à poser", APPOINTMENT_TEXT_LIMITS.questions),
  observations: text("Observations", APPOINTMENT_TEXT_LIMITS.observations),
  reminder: z
    .string({ error: "Rappel invalide" })
    .refine((value) => REMINDER_VALUES.includes(value), "Rappel invalide"),
});

// Entrée envoyée par le formulaire, données normalisées après validation
export type AppointmentInput = z.input<typeof appointmentInputSchema>;
export type AppointmentData = z.output<typeof appointmentInputSchema>;

// Identifiant d'un rendez-vous (cuid généré par Prisma)
export const appointmentIdSchema = z
  .string({ error: "Rendez-vous introuvable" })
  .min(1, "Rendez-vous introuvable")
  .max(64, "Rendez-vous introuvable");
