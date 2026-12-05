import type { Seizure } from "@/features/calendar/types";
import { durationLabel, formatSeconds } from "@/features/calendar/duration";
import { formatTriggers, seizureTypeLabel } from "@/features/calendar/options";
import { byOccurrence } from "@/features/calendar/seizure";
import { computeStats, monthlyCounts } from "@/features/stats/stats";

// "2026-11-24" -> "24/11/2026" (sans passer par Date, donc sans décalage de fuseau)
export function formatDate(key: string) {
  return key.split("-").reverse().join("/");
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
export function buildSummaryLines(seizures: Seizure[], today = new Date()): string[] {
  const stats = computeStats(seizures, today);
  const months = monthlyCounts(seizures);

  const lines = [`Nombre total de crises : ${stats.total}`];

  // Détail mensuel seulement si la période couvre plusieurs mois
  if (months.length > 1) {
    const perMonth = months.map(([key, count]) => [key.split("-").reverse().join("/"), count]);
    lines.push(`Par mois : ${formatCounts(perMonth as CountList)}`);
  }

  lines.push(`Par type : ${formatCounts(stats.byType)}`);

  lines.push(
    stats.averageDurationSeconds !== null
      ? `Durée moyenne : ${formatSeconds(stats.averageDurationSeconds)} (calculée sur ${stats.durationsUsed} crise(s) dont la durée est renseignée)`
      : "Durée moyenne : non calculable (durées non renseignées)",
  );

  lines.push(`Déclencheurs notés : ${formatCounts(stats.byTrigger)}`);

  if (stats.lastDate) lines.push(`Dernière crise : ${formatDate(stats.lastDate)}`);

  return lines;
}

// Lignes du tableau détaillé : libellés français, durée et déclencheurs en texte
export function buildTableRows(seizures: Seizure[]): string[][] {
  return [...seizures]
    .sort(byOccurrence)
    .map((s) => [
      formatDate(s.date),
      s.time,
      seizureTypeLabel(s.type),
      durationLabel(s.durationSeconds),
      formatTriggers(s.triggers),
      s.notes ?? "",
    ]);
}

type ExportOptions = {
  seizures: Seizure[];
  userName: string;
  periodLabel: string;
};

export async function exportSeizuresPdf({ seizures, userName, periodLabel }: ExportOptions) {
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
  doc.text("Journal des crises d'épilepsie", 14, y);
  y += 9;

  doc.setFontSize(10);
  doc.setTextColor(90);
  if (userName) {
    doc.text(`Patient : ${userName}`, 14, y);
    y += 5;
  }
  const periodLines = doc.splitTextToSize(`Période : ${periodLabel}`, pageWidth - 28) as string[];
  doc.text(periodLines, 14, y);
  y += periodLines.length * 5;
  doc.text(`Document généré le ${formatDate(dateKey(new Date()))}`, 14, y);
  y += 9;
  doc.setTextColor(0);

  // Résumé
  doc.setFontSize(12);
  doc.text("Résumé", 14, y);
  y += 6;
  doc.setFontSize(10);

  const summary = buildSummaryLines(sorted);

  for (const line of summary) {
    const wrapped = doc.splitTextToSize(line, pageWidth - 28) as string[];
    doc.text(wrapped, 14, y);
    y += wrapped.length * 5;
  }
  y += 4;

  // Tableau détaillé
  autoTable(doc, {
    startY: y,
    head: [["Date", "Heure", "Type", "Durée", "Déclencheurs", "Notes"]],
    body: buildTableRows(sorted),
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
      "Document généré à partir de notes saisies par le patient. Il ne constitue pas un avis médical.",
      14,
      pageHeight - 8
    );
    doc.text(`Page ${i} / ${pages}`, pageWidth - 14, pageHeight - 8, { align: "right" });
  }

  doc.save(`journal-crises-${dateKey(new Date())}.pdf`);
}
