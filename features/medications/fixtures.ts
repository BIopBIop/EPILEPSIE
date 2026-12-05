import type { Medication, MedicationIntake } from "@/features/medications/types";

// Données fictives pour les tests : aucun traitement ni donnée de santé réels.
export function fakeMedication(overrides: Partial<Medication> = {}): Medication {
  return {
    id: "m1",
    name: "Médicament fictif A",
    dose: "500",
    doseUnit: "mg",
    frequency: "daily",
    weekDays: [],
    times: ["08:00", "20:00"],
    startDate: "2026-11-01",
    endDate: null,
    instructions: "",
    remindersEnabled: false,
    reminderMinutesBefore: 0,
    archived: false,
    ...overrides,
  };
}

export function fakeIntake(overrides: Partial<MedicationIntake> = {}): MedicationIntake {
  return {
    id: "i1",
    medicationId: "m1",
    scheduledDate: "2026-12-05",
    scheduledTime: "08:00",
    status: "taken",
    recordedAt: "2026-12-05T07:05:00.000Z",
    ...overrides,
  };
}

// Entrée de formulaire valide correspondant à fakeMedication
export function fakeMedicationInput() {
  return {
    name: "Médicament fictif A",
    dose: "500",
    doseUnit: "mg",
    frequency: "daily",
    weekDays: [] as number[],
    times: ["08:00", "20:00"],
    startDate: "2026-11-01",
    endDate: "",
    instructions: "",
    remindersEnabled: false,
    reminderMinutesBefore: 0,
  };
}
