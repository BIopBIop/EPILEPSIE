// Types échangés entre le serveur et le navigateur (jamais de userId).

export type Medication = {
  id: string;
  name: string;
  dose: string; // quantité normalisée, ex. "500" ou "12.5"
  doseUnit: string;
  frequency: string; // voir FREQUENCY_OPTIONS
  weekDays: number[]; // 1 = lundi … 7 = dimanche
  times: string[]; // HH:MM triés
  startDate: string; // AAAA-MM-JJ
  endDate: string | null; // AAAA-MM-JJ incluse
  instructions: string;
  remindersEnabled: boolean;
  reminderMinutesBefore: number;
  archived: boolean;
};

export type IntakeStatus = "taken" | "missed";

export type MedicationIntake = {
  id: string;
  medicationId: string;
  scheduledDate: string; // AAAA-MM-JJ
  scheduledTime: string; // HH:MM
  status: IntakeStatus;
  recordedAt: string; // instant ISO de l'enregistrement
};

// Prise prévue d'un traitement à une date et un horaire donnés
export type ScheduledDose = { medicationId: string; date: string; time: string };
