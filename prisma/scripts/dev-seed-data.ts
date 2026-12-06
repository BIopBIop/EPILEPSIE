// Données FICTIVES du compte de développement (issue #115), utilisées par seed-dev.ts.
// Aucune donnée réelle : crises, rendez-vous et traitements sont générés. Fonctions pures,
// sans base : testées par dev-seed-data.test.ts.
//
// Les dates sont calculées à partir du jour d'exécution : le calendrier, les statistiques et
// les traitements montrent toujours des données récentes. Le générateur à graine donne le
// même jeu pour un même jour.
import type { SeizureTriggerCode, SeizureTypeCode } from "@/features/calendar/options";
import { seededRandom } from "@/features/community-stats/dev-seed-data";
import { addDays } from "@/features/medications/schedule";
import { DEFAULT_TIME_ZONE, localDateTime, zonedDateTimeToInstant } from "@/lib/time-zone";

export const DEV_SEED_DAYS = 180;

export type DevSeizure = {
  occurredAt: Date;
  timeZone: string;
  type: SeizureTypeCode;
  durationSeconds: number | null;
  triggers: SeizureTriggerCode[];
  notes: string | null;
};

export type DevAppointment = {
  date: string;
  time: string;
  type: string;
  professional: string;
  address: string;
  description: string;
  notes: string;
  questions: string;
  observations: string;
  reminder: string;
};

export type DevMedication = {
  name: string;
  dose: string;
  doseUnit: string;
  frequency: string;
  weekDays: number[];
  times: string[];
  startDate: string;
  endDate: string | null;
  instructions: string;
  remindersEnabled: boolean;
  reminderMinutesBefore: number;
  // Prises enregistrées pour ce traitement (aucune pour « si besoin »)
  intakes: { scheduledDate: string; scheduledTime: string; status: "taken" | "missed" }[];
};

export type DevSeedData = {
  seizures: DevSeizure[];
  appointments: DevAppointment[];
  medications: DevMedication[];
};

// Absences fréquentes et crises tonico-cloniques rares, comme dans la démonstration de l'accueil
const TYPES: SeizureTypeCode[] = ["ABSENCE", "ABSENCE", "ABSENCE", "FOCAL", "FOCAL", "MYOCLONIC", "TONIC_CLONIC"];
const DURATIONS: Record<SeizureTypeCode, [number, number]> = {
  ABSENCE: [8, 40],
  FOCAL: [30, 120],
  MYOCLONIC: [3, 15],
  TONIC_CLONIC: [60, 180],
  OTHER: [10, 60],
};
const TRIGGERS: SeizureTriggerCode[] = ["FATIGUE", "SLEEP_DEPRIVATION", "STRESS", "MISSED_MEDICATION"];
const pad = (n: number) => String(n).padStart(2, "0");

export function buildDevSeedData(now: Date = new Date(), seed = 115): DevSeedData {
  const random = seededRandom(seed);
  const between = (min: number, max: number) => min + Math.floor(random() * (max - min + 1));
  const today = localDateTime(now, DEFAULT_TIME_ZONE).date;

  // Environ une crise tous les huit jours sur les six derniers mois, jamais dans le futur
  const seizures: DevSeizure[] = [];
  for (let daysAgo = DEV_SEED_DAYS; daysAgo >= 1; daysAgo--) {
    if (random() >= 0.12) continue;
    const date = addDays(today, -daysAgo);
    const time = `${pad(between(0, 23))}:${pad(between(0, 11) * 5)}`;
    const type = TYPES[between(0, TYPES.length - 1)];
    const [min, max] = DURATIONS[type];
    const triggers = TRIGGERS.filter(() => random() < 0.25).slice(0, 2);
    seizures.push({
      occurredAt: zonedDateTimeToInstant(date, time, DEFAULT_TIME_ZONE),
      timeZone: DEFAULT_TIME_ZONE,
      type,
      // Une crise sur dix sans durée précisée, comme une saisie réelle incomplète
      durationSeconds: random() < 0.1 ? null : between(min, max),
      triggers,
      notes: random() < 0.15 ? "Note fictive de démonstration." : null,
    });
  }

  const appointment = (offset: number, time: string, type: string, extra: Partial<DevAppointment>) => ({
    date: addDays(today, offset),
    time,
    type,
    professional: "Dr Exemple (fictif)",
    address: "1 rue de l'Exemple, 75000 Paris",
    description: "",
    notes: "",
    questions: "",
    observations: "",
    reminder: "none",
    ...extra,
  });
  const appointments: DevAppointment[] = [
    appointment(-21, "10:30", "Consultation neurologique", {
      observations: "Observation fictive : traitement inchangé.",
    }),
    appointment(9, "14:00", "EEG", { description: "Examen fictif.", reminder: "48h" }),
    appointment(35, "09:15", "Consultation neurologique", {
      questions: "Question fictive à poser au médecin.",
      reminder: "7d",
    }),
  ];

  // Sept derniers jours de prises, dont un oubli, pour le traitement quotidien
  const dailyTimes = ["08:00", "20:00"];
  const intakes = Array.from({ length: 7 }, (_, i) => addDays(today, -(i + 1))).flatMap((date, i) =>
    dailyTimes.map((scheduledTime, j) => ({
      scheduledDate: date,
      scheduledTime,
      status: (i === 2 && j === 1 ? "missed" : "taken") as "taken" | "missed",
    })),
  );
  const medications: DevMedication[] = [
    {
      name: "Lévétiracétam (exemple fictif)",
      dose: "500",
      doseUnit: "mg",
      frequency: "daily",
      weekDays: [],
      times: dailyTimes,
      startDate: addDays(today, -DEV_SEED_DAYS),
      endDate: null,
      instructions: "Consigne fictive : pendant le repas.",
      remindersEnabled: false,
      reminderMinutesBefore: 0,
      intakes,
    },
    {
      name: "Traitement de secours (exemple fictif)",
      dose: "10",
      doseUnit: "mg",
      frequency: "as_needed",
      weekDays: [],
      times: [],
      startDate: addDays(today, -DEV_SEED_DAYS),
      endDate: null,
      instructions: "",
      remindersEnabled: false,
      reminderMinutesBefore: 0,
      intakes: [],
    },
  ];

  return { seizures, appointments, medications };
}
