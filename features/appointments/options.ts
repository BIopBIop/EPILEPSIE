// Types de rendez-vous et délais de rappel proposés. Aucune dépendance serveur : importable partout.

export type AppointmentTypeOption = {
  value: string;
  /** Icône décorative : le libellé est toujours affiché à côté (pas d'information par l'icône seule). */
  icon: string;
  /** Classes de la bordure de couleur, en complément de l'icône et du libellé. */
  accent: string;
  /** Vrai pour les consultations qui servent de point de départ au récapitulatif. */
  consultation: boolean;
};

export const APPOINTMENT_TYPE_OPTIONS: AppointmentTypeOption[] = [
  { value: "Consultation neurologique", icon: "🧠", accent: "border-l-violet-600", consultation: true },
  { value: "Consultation médicale", icon: "🩺", accent: "border-l-blue-600", consultation: true },
  { value: "EEG", icon: "📈", accent: "border-l-teal-600", consultation: false },
  { value: "IRM", icon: "🧲", accent: "border-l-cyan-600", consultation: false },
  { value: "Hospitalisation", icon: "🏥", accent: "border-l-amber-600", consultation: false },
  { value: "Urgences", icon: "🚑", accent: "border-l-red-600", consultation: false },
  { value: "Autre examen médical", icon: "📋", accent: "border-l-zinc-500", consultation: false },
];

export const APPOINTMENT_TYPES: string[] = APPOINTMENT_TYPE_OPTIONS.map((option) => option.value);

const FALLBACK_TYPE = APPOINTMENT_TYPE_OPTIONS[APPOINTMENT_TYPE_OPTIONS.length - 1];

export function appointmentTypeOption(type: string): AppointmentTypeOption {
  return APPOINTMENT_TYPE_OPTIONS.find((option) => option.value === type) ?? FALLBACK_TYPE;
}

export const REMINDER_OPTIONS = [
  { value: "none", label: "Pas de rappel" },
  { value: "24h", label: "24 heures avant" },
  { value: "48h", label: "48 heures avant" },
  { value: "7d", label: "7 jours avant" },
] as const;

export type ReminderValue = (typeof REMINDER_OPTIONS)[number]["value"];

export const REMINDER_VALUES: string[] = REMINDER_OPTIONS.map((option) => option.value);

export function reminderLabel(value: string): string {
  return REMINDER_OPTIONS.find((option) => option.value === value)?.label ?? "Pas de rappel";
}
