import { APP_TIME_ZONE, formatDate } from "@/features/appointments/time";
import { frequencyLabel, WEEKDAY_OPTIONS } from "@/features/medications/options";
import type { Medication } from "@/features/medications/types";

// Textes d'affichage des traitements. Aucune dépendance serveur : importable partout.

// "12.5" + "mg" -> "12,5 mg"
export function formatDose(medication: Pick<Medication, "dose" | "doseUnit">): string {
  return `${medication.dose.replace(".", ",")} ${medication.doseUnit}`;
}

// "Tous les jours à 08:00 et 20:00" ; "Lundi, jeudi à 09:00" ; "Si besoin (sans horaire fixe)"
export function describeSchedule(medication: Pick<Medication, "frequency" | "weekDays" | "times">): string {
  const times = medication.times.length > 0 ? ` à ${joinFr(medication.times)}` : "";
  if (medication.frequency === "weekly") {
    const days = WEEKDAY_OPTIONS.filter((day) => medication.weekDays.includes(day.value)).map((day) => day.label);
    const list = joinFr(days);
    return `${list.charAt(0).toUpperCase()}${list.slice(1).toLowerCase()}${times}`;
  }
  return `${frequencyLabel(medication.frequency)}${times}`;
}

// ["a", "b", "c"] -> "a, b et c"
function joinFr(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} et ${items[items.length - 1]}`;
}

// Période du traitement : "Depuis le 01/11/2026" ou "Du 01/11/2026 au 30/11/2026"
export function describePeriod(medication: Pick<Medication, "startDate" | "endDate">): string {
  return medication.endDate
    ? `Du ${formatDate(medication.startDate)} au ${formatDate(medication.endDate)}`
    : `Depuis le ${formatDate(medication.startDate)}`;
}

const RECORDED_AT_FORMAT = new Intl.DateTimeFormat("fr-FR", {
  timeZone: APP_TIME_ZONE,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

// Instant d'enregistrement dans le fuseau de l'application : identique sur le serveur
// et dans le navigateur, donc sans écart d'hydratation. "05/12/2026 à 08:03"
export function formatRecordedAt(iso: string): string {
  return RECORDED_AT_FORMAT.format(new Date(iso)).replace(" ", " à ");
}
