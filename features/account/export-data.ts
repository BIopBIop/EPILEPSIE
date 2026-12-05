import type { Appointment } from "@/features/appointments/types";
import type { Seizure } from "@/features/calendar/types";
import type { EmergencyCardData } from "@/features/emergency/types";
import type { Medication, MedicationIntake } from "@/features/medications/types";
import { visibleEmail } from "@/features/auth/username";

type ExportUser = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  username?: string | null;
  createdAt: Date;
};

export type AccountExport = {
  exportedAt: string;
  user: {
    id: string;
    name: string;
    username: string | null;
    // null pour un compte inscrit avec un identifiant : l'adresse factice n'est pas exportée
    email: string | null;
    emailVerified: boolean;
    createdAt: string;
  };
  seizures: Seizure[];
  appointments: Appointment[];
  medications: Medication[];
  medicationIntakes: MedicationIntake[];
  emergencyCard: EmergencyCardData | null;
  // Choix pour les statistiques globales, null si la question n'a pas reçu de réponse
  statsConsent: { consented: boolean; birthYear: number | null } | null;
};

// Crises : instant UTC, fuseau, date et heure locales, codes stables (libellés dans
// features/calendar/options.ts), durée en secondes, déclencheurs et notes
const SEIZURE_KEYS = [
  "id", "occurredAt", "timeZone", "date", "time", "type", "durationSeconds", "triggers", "notes",
] as const;
const APPOINTMENT_KEYS = [
  "id", "date", "time", "type", "professional", "address", "description",
  "notes", "questions", "observations", "reminder",
] as const;
const MEDICATION_KEYS = [
  "id", "name", "dose", "doseUnit", "frequency", "weekDays", "times", "startDate", "endDate",
  "instructions", "remindersEnabled", "reminderMinutesBefore", "archived",
] as const;
const INTAKE_KEYS = ["id", "medicationId", "scheduledDate", "scheduledTime", "status", "recordedAt"] as const;
const CARD_KEYS = [
  "fullName", "contactName", "contactPhone", "epilepsyType", "usualDuration",
  "doList", "dontList", "medications", "allergies", "neurologistName", "neurologistPhone",
] as const;

// Liste blanche : sessions, comptes (mot de passe hashé), tokens et userId internes
// des autres tables ne sont jamais copiés dans l'export.
export function buildAccountExport(
  input: {
    user: ExportUser;
    seizures: Seizure[];
    appointments: Appointment[];
    medications: Medication[];
    medicationIntakes: MedicationIntake[];
    emergencyCard: EmergencyCardData | null;
    statsConsent?: { consented: boolean; birthYear: number | null } | null;
  },
  now = new Date(),
): AccountExport {
  const { user } = input;
  const email = visibleEmail(user.email);
  return {
    exportedAt: now.toISOString(),
    user: {
      id: user.id,
      name: user.name,
      username: user.username ?? null,
      email,
      emailVerified: email !== null && user.emailVerified,
      createdAt: user.createdAt.toISOString(),
    },
    seizures: input.seizures.map(
      (s) => Object.fromEntries(SEIZURE_KEYS.map((k) => [k, s[k]])) as Seizure,
    ),
    appointments: input.appointments.map(
      (a) => Object.fromEntries(APPOINTMENT_KEYS.map((k) => [k, a[k]])) as Appointment,
    ),
    medications: input.medications.map(
      (m) => Object.fromEntries(MEDICATION_KEYS.map((k) => [k, m[k]])) as Medication,
    ),
    medicationIntakes: input.medicationIntakes.map(
      (i) => Object.fromEntries(INTAKE_KEYS.map((k) => [k, i[k]])) as MedicationIntake,
    ),
    emergencyCard: input.emergencyCard
      ? (Object.fromEntries(
          CARD_KEYS.map((k) => [k, input.emergencyCard![k]]),
        ) as EmergencyCardData)
      : null,
    statsConsent: input.statsConsent
      ? { consented: input.statsConsent.consented, birthYear: input.statsConsent.birthYear }
      : null,
  };
}