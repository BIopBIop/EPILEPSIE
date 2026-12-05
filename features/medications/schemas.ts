import { z } from "zod";
import { isWithinYearsAhead } from "@/features/appointments/schemas";
import { isValidDateKey } from "@/features/calendar/validate-date";
import { DOSE_UNIT_VALUES, FREQUENCIES, REMINDER_OFFSETS } from "@/features/medications/options";

// Schémas partagés par le formulaire (contrôle immédiat) et par les Server Actions
// (contrôle de référence). Aucune dépendance serveur : importable partout.

export const MEDICATION_TEXT_LIMITS = {
  name: 120,
  instructions: 500,
} as const;

// Nombre maximal d'horaires de prise par jour
export const MAX_TIMES_PER_DAY = 6;

const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

// Quantité positive : jusqu'à 5 chiffres, puis jusqu'à 3 décimales (virgule ou point)
const DOSE_REGEX = /^\d{1,5}([.,]\d{1,3})?$/;

// "0500" -> "500" ; "12,50" -> "12.5"
export function normalizeDose(value: string): string {
  return String(Number(value.replace(",", ".")));
}

const dateKey = (label: string) =>
  z
    .string({ error: `${label} invalide` })
    .refine(isValidDateKey, `${label} invalide`)
    .refine((key) => isWithinYearsAhead(key), `${label} trop éloignée dans le futur`);

// Les champs inconnus (userId injecté, archived, etc.) sont retirés par z.object.
export const medicationInputSchema = z
  .object({
    name: z
      .string({ error: "Nom du médicament invalide" })
      .trim()
      .min(1, "Indique le nom du médicament.")
      .max(MEDICATION_TEXT_LIMITS.name, `Nom du médicament : ${MEDICATION_TEXT_LIMITS.name} caractères au maximum.`),
    dose: z
      .string({ error: "Dose invalide" })
      .trim()
      .regex(DOSE_REGEX, "Dose invalide : indique un nombre, par exemple 500 ou 12,5.")
      .refine((value) => Number(value.replace(",", ".")) > 0, "La dose doit être supérieure à zéro.")
      .transform(normalizeDose),
    doseUnit: z
      .string({ error: "Unité invalide" })
      .refine((value) => DOSE_UNIT_VALUES.includes(value), "Unité invalide"),
    frequency: z
      .string({ error: "Fréquence invalide" })
      .refine((value) => FREQUENCIES.includes(value), "Fréquence invalide"),
    weekDays: z
      .array(z.number({ error: "Jour invalide" }).int("Jour invalide").min(1, "Jour invalide").max(7, "Jour invalide"), {
        error: "Jours de prise invalides",
      })
      .max(7, "Jours de prise invalides"),
    times: z
      .array(z.string({ error: "Horaire invalide" }).regex(TIME_REGEX, "Horaire invalide"), {
        error: "Horaires invalides",
      })
      .max(MAX_TIMES_PER_DAY, `${MAX_TIMES_PER_DAY} horaires de prise au maximum par jour.`),
    startDate: dateKey("Date de début"),
    // Chaîne vide : traitement sans date de fin prévue
    endDate: z.union([z.literal(""), dateKey("Date de fin")], { error: "Date de fin invalide" }),
    instructions: z
      .string({ error: "Consignes : texte invalide." })
      .trim()
      .max(
        MEDICATION_TEXT_LIMITS.instructions,
        `Consignes : ${MEDICATION_TEXT_LIMITS.instructions} caractères au maximum.`,
      ),
    remindersEnabled: z.boolean({ error: "Choix des rappels invalide" }),
    reminderMinutesBefore: z
      .number({ error: "Moment du rappel invalide" })
      .refine((value) => REMINDER_OFFSETS.includes(value), "Moment du rappel invalide"),
  })
  .superRefine((value, ctx) => {
    const issue = (message: string, path: string) => ctx.addIssue({ code: "custom", message, path: [path] });

    if (value.frequency !== "as_needed") {
      if (value.times.length === 0) issue("Ajoute au moins un horaire de prise.", "times");
      if (new Set(value.times).size !== value.times.length) issue("Deux horaires de prise sont identiques.", "times");
    }
    if (value.frequency === "weekly" && value.weekDays.length === 0) {
      issue("Choisis au moins un jour de prise.", "weekDays");
    }
    if (value.endDate !== "" && value.endDate < value.startDate) {
      issue("La date de fin doit être après la date de début.", "endDate");
    }
  })
  // Données normalisées : seules les informations utiles à la fréquence choisie sont gardées
  .transform((value) => ({
    ...value,
    weekDays: value.frequency === "weekly" ? [...new Set(value.weekDays)].sort((a, b) => a - b) : [],
    times: value.frequency === "as_needed" ? [] : [...value.times].sort(),
    endDate: value.endDate === "" ? null : value.endDate,
    // Pas d'horaire, donc pas de rappel, pour une prise « si besoin »
    remindersEnabled: value.frequency === "as_needed" ? false : value.remindersEnabled,
  }));

// Entrée envoyée par le formulaire, données normalisées après validation
export type MedicationInput = z.input<typeof medicationInputSchema>;
export type MedicationData = z.output<typeof medicationInputSchema>;

// Identifiant d'un traitement ou d'une prise (cuid généré par Prisma)
export const recordIdSchema = z
  .string({ error: "Élément introuvable" })
  .min(1, "Élément introuvable")
  .max(64, "Élément introuvable");

// Enregistrement d'une prise. date et time désignent la prise prévue ; ils sont ignorés
// pour un traitement « si besoin » (le serveur prend alors l'heure courante).
export const intakeInputSchema = z.object({
  medicationId: recordIdSchema,
  date: z.string({ error: "Date invalide" }).refine(isValidDateKey, "Date invalide").optional(),
  time: z.string({ error: "Horaire invalide" }).regex(TIME_REGEX, "Horaire invalide").optional(),
  status: z.enum(["taken", "missed"], { error: "Statut de prise invalide" }),
});

export type IntakeInput = z.input<typeof intakeInputSchema>;
