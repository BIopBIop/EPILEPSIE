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

// Libellés français des délais de rappel, repris par le dictionnaire français
export const REMINDER_LABELS: Record<ReminderValue, string> = Object.fromEntries(
  REMINDER_OPTIONS.map((option) => [option.value, option.label]),
) as Record<ReminderValue, string>;

// Libellé d'un délai de rappel dans une langue (t.appointments.reminders), français par défaut
export function reminderLabel(value: string, labels: Record<ReminderValue, string> = REMINDER_LABELS): string {
  return Object.hasOwn(labels, value) ? labels[value as ReminderValue] : labels.none;
}

// Le type d'un rendez-vous est enregistré par son libellé français ("Consultation médicale") :
// il sert de clé. Une autre langue l'affiche avec sa traduction (t.appointments.types).
export function appointmentTypeLabel(type: string, labels?: Record<string, string>): string {
  return labels && Object.hasOwn(labels, type) ? labels[type] : type;
}
