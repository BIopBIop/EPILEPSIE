import type { LocalNow } from "@/features/appointments/types";
import type { Medication, MedicationIntake, ScheduledDose } from "@/features/medications/types";

// Calcul des prises prévues et des rappels, sans Next.js, Prisma ni horloge implicite :
// l'instant de référence (`now`) est toujours fourni, dans le fuseau de l'application.
//
// Les dates sont des clés "AAAA-MM-JJ" manipulées en UTC : un jour vaut toujours 24 h,
// donc les changements d'heure (été / hiver) ne décalent ni les jours ni l'alternance
// « un jour sur deux ». Les horaires "HH:MM" sont des heures locales murales :
// une prise à 08:00 reste à 08:00 avant et après le changement d'heure.

const DAY_MS = 86_400_000;

// Nombre de jours examinés au maximum pour trouver les prochaines prises
const NEXT_DOSES_HORIZON_DAYS = 400;

type Schedulable = Pick<
  Medication,
  "id" | "frequency" | "weekDays" | "times" | "startDate" | "endDate" | "archived"
>;

function keyToUtc(key: string): number {
  const [year, month, day] = key.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
}

function utcToKey(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

// "2026-12-31" + 1 -> "2027-01-01"
export function addDays(key: string, days: number): string {
  return utcToKey(keyToUtc(key) + days * DAY_MS);
}

// Nombre de jours de `from` à `to` (négatif si `to` est avant `from`)
export function daysBetween(from: string, to: string): number {
  return Math.round((keyToUtc(to) - keyToUtc(from)) / DAY_MS);
}

// Jour ISO de la semaine : 1 = lundi … 7 = dimanche
export function isoWeekday(key: string): number {
  const day = new Date(keyToUtc(key)).getUTCDay(); // 0 = dimanche
  return day === 0 ? 7 : day;
}

// "08:30" -> 510 minutes depuis minuit
export function toMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

// 510 -> "08:30" ; borné à la journée (00:00 à 23:59)
export function fromMinutes(total: number): string {
  const clamped = Math.min(Math.max(total, 0), 23 * 60 + 59);
  return `${String(Math.floor(clamped / 60)).padStart(2, "0")}:${String(clamped % 60).padStart(2, "0")}`;
}

// Vrai si la date est dans la période du traitement (début et fin incluses)
export function isWithinPeriod(medication: Schedulable, date: string): boolean {
  if (date < medication.startDate) return false;
  return medication.endDate === null || date <= medication.endDate;
}

// Vrai si le traitement prévoit des prises ce jour-là (jamais pour « si besoin » ni archivé)
export function isScheduledOn(medication: Schedulable, date: string): boolean {
  if (medication.archived || !isWithinPeriod(medication, date)) return false;
  switch (medication.frequency) {
    case "daily":
      return true;
    case "every_other_day":
      return daysBetween(medication.startDate, date) % 2 === 0;
    case "weekly":
      return medication.weekDays.includes(isoWeekday(date));
    default:
      return false;
  }
}

// Prises prévues d'un traitement à une date, dans l'ordre des horaires
export function dosesOn(medication: Schedulable, date: string): ScheduledDose[] {
  if (!isScheduledOn(medication, date)) return [];
  return [...medication.times].sort().map((time) => ({ medicationId: medication.id, date, time }));
}

// Prochaines prises strictement après l'instant `now` (au plus `count`)
export function nextDoses(medication: Schedulable, now: LocalNow, count = 3): ScheduledDose[] {
  const result: ScheduledDose[] = [];
  if (medication.archived || medication.times.length === 0) return result;

  // Inutile de chercher avant le début du traitement
  let date = medication.startDate > now.date ? medication.startDate : now.date;
  for (let i = 0; i < NEXT_DOSES_HORIZON_DAYS && result.length < count; i++, date = addDays(date, 1)) {
    if (medication.endDate !== null && date > medication.endDate) break;
    for (const dose of dosesOn(medication, date)) {
      if (date === now.date && dose.time <= now.time) continue;
      result.push(dose);
      if (result.length === count) break;
    }
  }
  return result;
}

// Clé unique d'une prise prévue : sert à rapprocher prises et enregistrements
// et à ne jamais produire deux rappels pour la même prise.
export function doseKey(dose: { medicationId: string; date: string; time: string }): string {
  return `${dose.medicationId}|${dose.date}|${dose.time}`;
}

export function intakeKey(intake: Pick<MedicationIntake, "medicationId" | "scheduledDate" | "scheduledTime">): string {
  return doseKey({ medicationId: intake.medicationId, date: intake.scheduledDate, time: intake.scheduledTime });
}

// Heure d'affichage du rappel d'une prise (avance appliquée, sans changer de jour)
export function reminderTime(time: string, minutesBefore: number): string {
  return fromMinutes(toMinutes(time) - minutesBefore);
}

export type DueReminder = ScheduledDose & { key: string; medicationName: string };

/**
 * Rappels à afficher à l'instant `now` : prises du jour dont l'heure de rappel est
 * atteinte et qui ne sont pas encore renseignées (effectuée ou oubliée).
 *
 * - traitements archivés, « si besoin » ou sans rappel activé : aucun rappel ;
 * - une prise produit au plus un rappel (clé unique), même si l'horaire est en double ;
 * - un rappel ne modifie jamais le traitement ni les prises : il est seulement calculé.
 */
export function dueReminders(
  medications: (Schedulable & Pick<Medication, "name" | "remindersEnabled" | "reminderMinutesBefore">)[],
  intakes: Pick<MedicationIntake, "medicationId" | "scheduledDate" | "scheduledTime">[],
  now: LocalNow,
): DueReminder[] {
  const recorded = new Set(intakes.map(intakeKey));
  const reminders = new Map<string, DueReminder>();

  for (const medication of medications) {
    if (!medication.remindersEnabled) continue;
    for (const dose of dosesOn(medication, now.date)) {
      const key = doseKey(dose);
      if (recorded.has(key) || reminders.has(key)) continue;
      if (reminderTime(dose.time, medication.reminderMinutesBefore) > now.time) continue;
      reminders.set(key, { ...dose, key, medicationName: medication.name });
    }
  }
  return [...reminders.values()].sort((a, b) => a.time.localeCompare(b.time));
}
