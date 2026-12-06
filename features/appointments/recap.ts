import { appointmentTypeLabel, appointmentTypeOption } from "@/features/appointments/options";
import { seizureTypeLabel, triggerLabels } from "@/features/calendar/options";
import { sortKey } from "@/features/appointments/time";
import type { Appointment, LocalNow, RecapSeizure } from "@/features/appointments/types";
import { createI18n, type I18n } from "@/lib/i18n/i18n";
import { formatDateKey } from "@/lib/i18n/dates";

// Récapitulatif des événements depuis la dernière consultation, à relire et modifier
// par l'utilisateur avant de s'en servir. Fonction pure : rien n'est envoyé ni enregistré.

// Sans consultation précédente, le récapitulatif couvre les 3 derniers mois
const FALLBACK_MONTHS = 3;
const LAST_SEIZURES_SHOWN = 5;

type RecapInput = {
  appointment: Appointment;
  appointments: Appointment[];
  seizures: RecapSeizure[];
  now: LocalNow;
  // Langue du texte produit, français par défaut
  i18n?: I18n;
};

// "2026-11-24" moins n mois -> "2026-08-24" (jour ramené au dernier jour du mois si besoin)
export function monthsBefore(key: string, months: number): string {
  const [year, month, day] = key.split("-").map(Number);
  const total = year * 12 + (month - 1) - months;
  const y = Math.floor(total / 12);
  const m = total % 12;
  const lastDay = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return `${y}-${String(m + 1).padStart(2, "0")}-${String(Math.min(day, lastDay)).padStart(2, "0")}`;
}

// Dernière consultation (neurologique ou médicale) avant le rendez-vous, s'il y en a une
export function previousConsultation(
  appointment: Appointment,
  appointments: Appointment[],
): Appointment | null {
  const before = appointments
    .filter(
      (a) =>
        a.id !== appointment.id &&
        appointmentTypeOption(a.type).consultation &&
        sortKey(a) < sortKey(appointment),
    )
    .sort((a, b) => sortKey(b).localeCompare(sortKey(a)));
  return before[0] ?? null;
}

// Libellés comptés, du plus fréquent au moins fréquent, puis par ordre alphabétique
function countLabels(labels: string[], collator: string): [string, number][] {
  const counts = new Map<string, number>();
  for (const label of labels) counts.set(label, (counts.get(label) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], collator));
}

// Crises par mois, mois sans crise inclus, entre deux dates AAAA-MM-JJ
function perMonth(list: RecapSeizure[], from: string, until: string): [string, number][] {
  const counts = new Map<string, number>();
  for (const s of list) counts.set(s.date.slice(0, 7), (counts.get(s.date.slice(0, 7)) ?? 0) + 1);
  const result: [string, number][] = [];
  let [y, m] = from.slice(0, 7).split("-").map(Number);
  const [endY, endM] = until.slice(0, 7).split("-").map(Number);
  while (y < endY || (y === endY && m <= endM)) {
    const key = `${y}-${String(m).padStart(2, "0")}`;
    result.push([key, counts.get(key) ?? 0]);
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  return result;
}

const formatCounts = (items: [string, number][]) =>
  items.map(([label, count]) => `${label} (${count})`).join(", ");

export function buildConsultationRecap({
  appointment,
  appointments,
  seizures,
  now,
  i18n = createI18n("fr"),
}: RecapInput): string {
  const { t, format, intlLocale } = i18n;
  const r = t.appointments.recap;
  const formatDate = (key: string) => formatDateKey(key, intlLocale);
  const typeLabel = (type: string) => appointmentTypeLabel(type, t.appointments.types);
  // Fin de période : le rendez-vous s'il est passé, sinon maintenant
  const end = sortKey(appointment) < sortKey(now) ? appointment : now;
  const previous = previousConsultation(appointment, appointments);
  const startKey = previous ? sortKey(previous) : `${monthsBefore(end.date, FALLBACK_MONTHS)} 00:00`;
  const startDate = startKey.slice(0, 10);

  const inPeriod = seizures
    .filter((s) => sortKey(s) > startKey && sortKey(s) <= sortKey(end))
    .sort((a, b) => sortKey(a).localeCompare(sortKey(b)));

  const who = appointment.professional ? ` (${appointment.professional})` : "";
  const lines = [
    format(r.heading, {
      date: formatDate(appointment.date),
      time: appointment.time,
      type: typeLabel(appointment.type),
      who,
    }),
    previous
      ? format(r.periodSince, {
          date: formatDate(previous.date),
          type: typeLabel(previous.type),
          until: formatDate(end.date),
        })
      : format(r.periodFallback, {
          months: FALLBACK_MONTHS,
          from: formatDate(startDate),
          until: formatDate(end.date),
        }),
    "",
    format(r.count, { count: inPeriod.length }),
  ];

  if (inPeriod.length > 0) {
    const last = inPeriod.slice(-LAST_SEIZURES_SHOWN).reverse();
    lines.push(
      format(r.lastSeizures, {
        list: last.map((s) => format(r.dateAt, { date: formatDate(s.date), time: s.time })).join(", "),
      }),
    );
    lines.push(
      format(r.types, {
        list: formatCounts(countLabels(inPeriod.map((s) => seizureTypeLabel(s.type, t.seizure)), intlLocale)),
      }),
    );
    const months = perMonth(inPeriod, startDate, end.date).map(
      ([key, count]) => [key.split("-").reverse().join("/"), count] as [string, number],
    );
    lines.push(format(r.perMonth, { list: formatCounts(months) }));
    // Une crise avec plusieurs déclencheurs compte pour chacun ; sans déclencheur : « Aucun identifié »
    const triggers = countLabels(inPeriod.flatMap((s) => triggerLabels(s.triggers, t.seizure)), intlLocale);
    lines.push(format(r.triggers, { list: formatCounts(triggers) }));
  }

  lines.push(r.medicationsNotIncluded);
  lines.push("");
  lines.push(r.questions);
  lines.push(appointment.questions.trim() || r.noQuestions);

  return lines.join("\n");
}
