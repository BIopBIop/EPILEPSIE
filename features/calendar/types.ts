import type { SeizureTriggerCode, SeizureTypeCode } from "@/features/calendar/options";

// Crise échangée entre le serveur et le navigateur. Construite par toSeizure (seizure.ts).
export type Seizure = {
  id?: string;
  occurredAt: string; // instant ISO 8601 en UTC ("2026-11-10T08:15:00.000Z")
  timeZone: string; // fuseau IANA de la saisie ("Europe/Paris")
  // Date et heure locales de la crise dans timeZone, calculées à partir de occurredAt :
  // jamais stockées, elles servent au calendrier, aux statistiques et aux exports.
  date: string; // AAAA-MM-JJ
  time: string; // HH:MM
  type: SeizureTypeCode;
  durationSeconds: number | null; // null : durée non précisée
  triggers: SeizureTriggerCode[]; // vide : aucun déclencheur identifié
  notes: string | null;
};
