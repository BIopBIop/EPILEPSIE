import { localDateTime } from "@/lib/time-zone";
import type { SeizureTriggerCode, SeizureTypeCode } from "@/features/calendar/options";
import type { Seizure } from "@/features/calendar/types";

// Valeurs structurées d'une crise, telles que stockées en base ou produites par le schéma Zod
export type SeizureFields = {
  id?: string;
  occurredAt: Date;
  timeZone: string;
  type: SeizureTypeCode;
  durationSeconds: number | null;
  triggers: SeizureTriggerCode[];
  notes: string | null;
};

// Valeurs structurées -> crise échangée avec le navigateur (date et heure locales calculées)
export function toSeizure(fields: SeizureFields): Seizure {
  const { date, time } = localDateTime(fields.occurredAt, fields.timeZone);
  const seizure: Seizure = {
    occurredAt: fields.occurredAt.toISOString(),
    timeZone: fields.timeZone,
    date,
    time,
    type: fields.type,
    durationSeconds: fields.durationSeconds,
    triggers: [...fields.triggers],
    notes: fields.notes,
  };
  return fields.id === undefined ? seizure : { id: fields.id, ...seizure };
}

// Ordre chronologique réel : l'instant, pas l'heure locale (deux fuseaux peuvent se croiser)
export function byOccurrence(a: Seizure, b: Seizure): number {
  return a.occurredAt.localeCompare(b.occurredAt);
}
