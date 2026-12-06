import type { Seizure } from "@/features/calendar/types";
import { durationLabel, formatSeconds } from "@/features/calendar/duration";
import { formatTriggers, seizureTypeLabel } from "@/features/calendar/options";
import { byOccurrence } from "@/features/calendar/seizure";
import { computeStats, monthlyCounts } from "@/features/stats/stats";
import { createI18n, type I18n } from "@/lib/i18n/i18n";
import { formatDateKey } from "@/lib/i18n/dates";

// Langue du PDF : celle de l'interface au moment de l'export, français par défaut
const FRENCH = createI18n("fr");

// "2026-11-24" -> "24/11/2026" (fr-FR, en-GB), en UTC donc sans décalage de fuseau
export function formatDate(key: string, i18n: I18n = FRENCH) {
  return formatDateKey(key, i18n.intlLocale);
}

// Date -> "AAAA-MM-JJ" (heure locale)
export function dateKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

type CountList = [string, number][];

const formatCounts = (items: CountList) =>
  items.map(([label, count]) => `${label} (${count})`).join(", ");

// Lignes de résumé affichées en tête du PDF
export function buildSummaryLines(seizures: Seizure[], today = new Date(), i18n: I18n = FRENCH): string[] {
  const { t, format } = i18n;
  const p = t.pdf;
  const stats = computeStats(seizures, today, t.seizure);
  const months = monthlyCounts(seizures);

  const lines = [format(p.total, { count: stats.total })];

  // Détail mensuel seulement si la période couvre plusieurs mois
  if (months.length > 1) {
    const perMonth = months.map(([key, count]) => [key.split("-").reverse().join("/"), count]);
    lines.push(format(p.perMonth, { list: formatCounts(perMonth as CountList) }));
  }

  lines.push(format(p.perType, { list: formatCounts(stats.byType) }));

  lines.push(
    stats.averageDurationSeconds !== null
      ? format(p.averageDuration, {
          duration: formatSeconds(stats.averageDurationSeconds),
          count: stats.durationsUsed,
        })
      : p.averageDurationUnavailable,
  );

  lines.push(format(p.triggers, { list: formatCounts(stats.byTrigger) }));

  if (stats.lastDate) lines.push(format(p.lastSeizure, { date: formatDate(stats.lastDate, i18n) }));

  return lines;
}

// Lignes du tableau détaillé : libellés dans la langue choisie, durée et déclencheurs en texte
export function buildTableRows(seizures: Seizure[], i18n: I18n = FRENCH): string[][] {
  const { t } = i18n;
  return [...seizures]
    .sort(byOccurrence)
    .map((s) => [
      formatDate(s.date, i18n),
      s.time,
      seizureTypeLabel(s.type, t.seizure),
      durationLabel(s.durationSeconds, t.calendar.durationNotSpecified),
      formatTriggers(s.triggers, t.seizure),
      s.notes ?? "",
    ]);
}

type ExportOptions = {
  seizures: Seizure[];
  userName: string;
  periodLabel: string;
  i18n?: I18n;
};

export async function exportSeizuresPdf({ seizures, userName, periodLabel, i18n = FRENCH }: ExportOptions) {
  const { t, format } = i18n;
  const p = t.pdf;
  // Import dynamique : la librairie ne se charge que quand on clique sur "Exporter"
  const { jsPDF } = await import("jspdf");
  const autoTable = (await import("jspdf-autotable")).default;

  const sorted = [...seizures].sort(byOccurrence);

  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  let y = 20;

  // En-tête
  doc.setFontSize(18);
  doc.text(p.title, 14, y);
  y += 9;

  doc.setFontSize(10);
  doc.setTextColor(90);
  if (userName) {
    doc.text(format(p.patient, { name: userName }), 14, y);
    y += 5;
  }
  const periodLines = doc.splitTextToSize(format(p.period, { period: periodLabel }), pageWidth - 28) as string[];
  doc.text(periodLines, 14, y);
  y += periodLines.length * 5;
  doc.text(format(p.generatedOn, { date: formatDate(dateKey(new Date()), i18n) }), 14, y);
  y += 9;
  doc.setTextColor(0);

  // Résumé
  doc.setFontSize(12);
  doc.text(p.summary, 14, y);
  y += 6;
  doc.setFontSize(10);

  const summary = buildSummaryLines(sorted, new Date(), i18n);

  for (const line of summary) {
    const wrapped = doc.splitTextToSize(line, pageWidth - 28) as string[];
    doc.text(wrapped, 14, y);
    y += wrapped.length * 5;
  }
  y += 4;

  // Tableau détaillé
  autoTable(doc, {
    startY: y,
    head: [[p.columns.date, p.columns.time, p.columns.type, p.columns.duration, p.columns.triggers, p.columns.notes]],
    body: buildTableRows(sorted, i18n),
    styles: { fontSize: 9 },
    headStyles: { fillColor: [37, 99, 235] },
    margin: { left: 14, right: 14, bottom: 16 },
  });

  // Pied de page sur chaque page
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(120);
    doc.text(
      p.disclaimer,
      14,
      pageHeight - 8
    );
    doc.text(format(p.page, { page: i, pages }), pageWidth - 14, pageHeight - 8, { align: "right" });
  }

  doc.save(`${p.fileName}-${dateKey(new Date())}.pdf`);
}
