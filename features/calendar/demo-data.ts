import { zonedDateTimeToInstant } from "@/lib/time-zone";
import type { SeizureTriggerCode, SeizureTypeCode } from "@/features/calendar/options";
import { toSeizure } from "@/features/calendar/seizure";
import type { CalendarAppointment, Seizure } from "@/features/calendar/types";

// Données fictives du calendrier de démonstration (mode "demo"), jamais enregistrées.
// Heures locales de Paris : le calcul ne dépend ni de la date du jour ni du fuseau de la machine.
const DEMO_TIME_ZONE = "Europe/Paris";

function demo(
  date: string,
  time: string,
  type: SeizureTypeCode,
  durationSeconds: number,
  triggers: SeizureTriggerCode[],
): Seizure {
  return toSeizure({
    occurredAt: zonedDateTimeToInstant(date, time, DEMO_TIME_ZONE),
    timeZone: DEMO_TIME_ZONE,
    type,
    durationSeconds,
    triggers,
    notes: null,
  });
}

export const fakeSeizures: Seizure[] = [
  // Septembre
  demo("2026-09-02", "08:15", "ABSENCE", 20, ["FATIGUE"]),
  demo("2026-09-05", "22:40", "FOCAL", 60, ["SLEEP_DEPRIVATION"]),
  demo("2026-09-09", "14:05", "MYOCLONIC", 10, ["STRESS"]),
  demo("2026-09-13", "07:30", "ABSENCE", 25, []),
  demo("2026-09-13", "19:10", "ABSENCE", 15, []),
  demo("2026-09-18", "11:20", "FOCAL", 90, ["STRESS"]),
  demo("2026-09-24", "03:50", "TONIC_CLONIC", 120, ["MISSED_MEDICATION"]),
  demo("2026-09-29", "16:45", "ABSENCE", 30, ["FATIGUE"]),

  // Octobre
  demo("2026-10-01", "09:00", "MYOCLONIC", 8, ["SLEEP_DEPRIVATION"]),
  demo("2026-10-04", "20:15", "ABSENCE", 20, []),
  demo("2026-10-08", "13:30", "FOCAL", 45, ["STRESS"]),
  demo("2026-10-12", "06:55", "MYOCLONIC", 12, ["SLEEP_DEPRIVATION"]),
  demo("2026-10-15", "18:25", "ABSENCE", 35, ["FATIGUE"]),
  demo("2026-10-15", "23:10", "FOCAL", 60, ["FATIGUE"]),
  demo("2026-10-21", "10:40", "ABSENCE", 20, []),
  demo("2026-10-26", "02:30", "TONIC_CLONIC", 180, ["SLEEP_DEPRIVATION"]),
  demo("2026-10-30", "15:05", "ABSENCE", 25, ["STRESS"]),

  // Novembre
  demo("2026-11-03", "08:20", "ABSENCE", 30, ["FATIGUE"]),
  demo("2026-11-06", "21:00", "MYOCLONIC", 10, ["SLEEP_DEPRIVATION"]),
  demo("2026-11-09", "12:15", "FOCAL", 60, ["STRESS"]),
  demo("2026-11-11", "17:45", "ABSENCE", 20, []),
  demo("2026-11-14", "07:10", "FOCAL", 75, ["MISSED_MEDICATION"]),
  demo("2026-11-14", "22:30", "ABSENCE", 15, ["FATIGUE"]),
  demo("2026-11-19", "14:50", "ABSENCE", 25, ["STRESS"]),
  demo("2026-11-22", "04:20", "TONIC_CLONIC", 120, ["SLEEP_DEPRIVATION"]),
  demo("2026-11-27", "19:35", "MYOCLONIC", 9, ["FATIGUE"]),
  demo("2026-11-30", "11:00", "ABSENCE", 30, []),

  // Décembre : mois affiché à l'ouverture, aligné sur la maquette de l'accueil (issue #85)
  demo("2026-12-03", "09:25", "ABSENCE", 20, ["FATIGUE"]),
  demo("2026-12-09", "22:00", "TONIC_CLONIC", 130, ["SLEEP_DEPRIVATION"]),
  demo("2026-12-18", "08:40", "ABSENCE", 25, ["STRESS"]),
  demo("2026-12-27", "21:15", "TONIC_CLONIC", 95, ["MISSED_MEDICATION"]),
];

// Rendez-vous fictifs, affichés en contour dans la grille de démonstration
export const fakeAppointments: CalendarAppointment[] = [
  { date: "2026-12-15", time: "10:30", type: "Consultation neurologique" },
];

// Mois ouvert et jour choisi au premier affichage de la démonstration : valeurs fixes, le
// rendu pré-calculé de l'accueil ne dépend pas de la date du jour.
export const DEMO_START = { year: 2026, month: 11, selected: "2026-12-09" } as const;
