import { zonedDateTimeToInstant } from "@/lib/time-zone";
import type { SeizureTriggerCode, SeizureTypeCode } from "@/features/calendar/options";
import { toSeizure } from "@/features/calendar/seizure";
import type { Seizure } from "@/features/calendar/types";

type FakeSeizureOptions = {
  id?: string;
  date?: string;
  time?: string;
  timeZone?: string;
  type?: SeizureTypeCode;
  durationSeconds?: number | null;
  triggers?: SeizureTriggerCode[];
  notes?: string | null;
};

// Crise fictive pour les tests : aucune donnée de santé réelle. La date et l'heure locales
// sont données comme dans le formulaire ; l'instant est calculé dans le fuseau (Paris par défaut).
export function fakeSeizure(options: FakeSeizureOptions = {}): Seizure {
  const {
    id,
    date = "2026-11-10",
    time = "12:00",
    timeZone = "Europe/Paris",
    type = "ABSENCE",
    durationSeconds = 30,
    triggers = ["FATIGUE"],
    notes = null,
  } = options;
  return toSeizure({
    ...(id === undefined ? {} : { id }),
    occurredAt: zonedDateTimeToInstant(date, time, timeZone),
    timeZone,
    type,
    durationSeconds,
    triggers,
    notes,
  });
}
