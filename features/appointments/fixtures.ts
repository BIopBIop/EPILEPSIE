import type { Appointment } from "@/features/appointments/types";

// Rendez-vous fictif pour les tests : aucune donnée de santé réelle.
export function fakeAppointment(overrides: Partial<Appointment> = {}): Appointment {
  return {
    id: "a1",
    date: "2026-12-10",
    time: "09:30",
    type: "Consultation neurologique",
    professional: "Dr Exemple",
    address: "1 rue Fictive, Paris",
    description: "",
    notes: "",
    questions: "",
    observations: "",
    reminder: "none",
    ...overrides,
  };
}
