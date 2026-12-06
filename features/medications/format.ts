import { APP_TIME_ZONE } from "@/features/appointments/time";
import { frequencyLabel } from "@/features/medications/options";
import type { Medication } from "@/features/medications/types";
import { createI18n, type I18n } from "@/lib/i18n/i18n";
import { formatDateKey, weekdayNamesLong } from "@/lib/i18n/dates";

// Textes d'affichage des traitements. Aucune dépendance serveur : importable partout.
// Chaque fonction reçoit la langue d'affichage (français par défaut) ; les valeurs stockées
// ne changent pas : dose normalisée ("12.5"), unité et fréquence en codes ou libellés français.

const FRENCH = createI18n("fr");

// Libellé d'une unité de dose stockée ("comprimé(s)") dans la langue d'affichage
export function doseUnitLabel(unit: string, i18n: I18n = FRENCH): string {
  const labels: Record<string, string> = i18n.t.medications.doseUnits;
  return Object.hasOwn(labels, unit) ? labels[unit] : unit;
}

// "12.5" + "mg" -> "12,5 mg" (fr) ou "12.5 mg" (en) : séparateur décimal de la langue
export function formatDose(medication: Pick<Medication, "dose" | "doseUnit">, i18n: I18n = FRENCH): string {
  const value = Number(medication.dose);
  const dose = Number.isFinite(value)
    ? i18n.number(value, { maximumFractionDigits: 3, useGrouping: false })
    : medication.dose;
  return `${dose} ${doseUnitLabel(medication.doseUnit, i18n)}`;
}

// "Tous les jours à 08:00 et 20:00" ; "Lundi, mercredi et vendredi à 09:00" ; "Si besoin (sans horaire fixe)"
export function describeSchedule(
  medication: Pick<Medication, "frequency" | "weekDays" | "times">,
  i18n: I18n = FRENCH,
): string {
  const { t, format, list, intlLocale } = i18n;
  const times = medication.times.length > 0 ? format(t.medications.atTimes, { times: list(medication.times) }) : "";
  if (medication.frequency === "weekly") {
    const names = weekdayNamesLong(intlLocale);
    const days = list([1, 2, 3, 4, 5, 6, 7].filter((day) => medication.weekDays.includes(day)).map((day) => names[day - 1]));
    return `${days.charAt(0).toLocaleUpperCase(intlLocale)}${days.slice(1)}${times}`;
  }
  return `${frequencyLabel(medication.frequency, t.medications.frequencies)}${times}`;
}

// Période du traitement : "Depuis le 01/11/2026" ou "Du 01/11/2026 au 30/11/2026"
export function describePeriod(medication: Pick<Medication, "startDate" | "endDate">, i18n: I18n = FRENCH): string {
  const { t, format, intlLocale } = i18n;
  const start = formatDateKey(medication.startDate, intlLocale);
  return medication.endDate
    ? format(t.medications.periodFromTo, { from: start, until: formatDateKey(medication.endDate, intlLocale) })
    : format(t.medications.periodSince, { from: start });
}

const recordedAtFormats = new Map<string, { date: Intl.DateTimeFormat; time: Intl.DateTimeFormat }>();

// Instant d'enregistrement dans le fuseau de l'application : identique sur le serveur
// et dans le navigateur, donc sans écart d'hydratation. "05/12/2026 à 08:03"
export function formatRecordedAt(iso: string, i18n: I18n = FRENCH): string {
  let formats = recordedAtFormats.get(i18n.intlLocale);
  if (!formats) {
    formats = {
      date: new Intl.DateTimeFormat(i18n.intlLocale, {
        timeZone: APP_TIME_ZONE,
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }),
      time: new Intl.DateTimeFormat(i18n.intlLocale, {
        timeZone: APP_TIME_ZONE,
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      }),
    };
    recordedAtFormats.set(i18n.intlLocale, formats);
  }
  const instant = new Date(iso);
  return i18n.format(i18n.t.medications.recordedAtValue, {
    date: formats.date.format(instant),
    time: formats.time.format(instant),
  });
}
