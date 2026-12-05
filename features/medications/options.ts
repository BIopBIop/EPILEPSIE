// Options proposées par le formulaire des traitements. Aucune dépendance serveur : importable partout.

export const FREQUENCY_OPTIONS = [
  { value: "daily", label: "Tous les jours" },
  { value: "every_other_day", label: "Un jour sur deux" },
  { value: "weekly", label: "Certains jours de la semaine" },
  { value: "as_needed", label: "Si besoin (sans horaire fixe)" },
] as const;

export type Frequency = (typeof FREQUENCY_OPTIONS)[number]["value"];

export const FREQUENCIES: string[] = FREQUENCY_OPTIONS.map((option) => option.value);

export function frequencyLabel(value: string): string {
  return FREQUENCY_OPTIONS.find((option) => option.value === value)?.label ?? value;
}

export const DOSE_UNITS = [
  "mg",
  "g",
  "µg",
  "mL",
  "goutte(s)",
  "comprimé(s)",
  "gélule(s)",
  "sachet(s)",
  "UI",
] as const;

export const DOSE_UNIT_VALUES: string[] = [...DOSE_UNITS];

// 1 = lundi … 7 = dimanche (numérotation ISO 8601)
export const WEEKDAY_OPTIONS = [
  { value: 1, label: "Lundi", short: "Lun" },
  { value: 2, label: "Mardi", short: "Mar" },
  { value: 3, label: "Mercredi", short: "Mer" },
  { value: 4, label: "Jeudi", short: "Jeu" },
  { value: 5, label: "Vendredi", short: "Ven" },
  { value: 6, label: "Samedi", short: "Sam" },
  { value: 7, label: "Dimanche", short: "Dim" },
] as const;

export const REMINDER_OFFSET_OPTIONS = [
  { value: 0, label: "À l'heure de la prise" },
  { value: 15, label: "15 minutes avant" },
  { value: 30, label: "30 minutes avant" },
  { value: 60, label: "1 heure avant" },
] as const;

export const REMINDER_OFFSETS: number[] = REMINDER_OFFSET_OPTIONS.map((option) => option.value);

export function reminderOffsetLabel(value: number): string {
  return REMINDER_OFFSET_OPTIONS.find((option) => option.value === value)?.label ?? "";
}

export const INTAKE_STATUS_LABELS = {
  taken: "Prise effectuée",
  missed: "Prise oubliée",
} as const;
