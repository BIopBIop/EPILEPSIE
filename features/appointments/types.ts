import type { Seizure } from "@/features/calendar/types";

// Rendez-vous tel qu'échangé entre le serveur et le navigateur (jamais de userId).
export type Appointment = {
  id: string;
  date: string; // AAAA-MM-JJ
  time: string; // HH:MM
  type: string;
  professional: string;
  address: string;
  description: string;
  notes: string;
  questions: string;
  observations: string;
  reminder: string;
};

// Champs d'une crise utiles au récapitulatif de consultation (date et heure locales, codes)
export type RecapSeizure = Pick<Seizure, "date" | "time" | "type" | "triggers">;

// Instant de référence (date et heure locales du fuseau de l'application)
export type LocalNow = { date: string; time: string };
