import { MIN_USERS } from "@/features/community-stats/options";
import type { Distribution, MonthPoint, QuarterDistribution } from "@/features/community-stats/types";
import { createI18n, type I18n } from "@/lib/i18n/i18n";
import { formatMonthKey } from "@/lib/i18n/dates";

// Graphiques des statistiques globales : SVG rendu côté serveur, sans JavaScript.
// Chaque valeur est aussi écrite en texte (légende, liste ou tableau) : l'information ne
// passe jamais par la couleur seule. Les infobulles natives (<title>) donnent la valeur au survol.
// Chaque composant reçoit la langue d'affichage (i18n), français par défaut.

const FRENCH = createI18n("fr");

export const formatNumber = (n: number, i18n: I18n = FRENCH) => i18n.number(n);

// 0,25 -> "25 %" (fr) ou "25%" (en)
export function percent(count: number, base: number, i18n: I18n = FRENCH): string {
  return base > 0 ? i18n.number(Math.round((count / base) * 100) / 100, { style: "percent" }) : "—";
}

const maskedText = (i18n: I18n) => i18n.format(i18n.t.communityStats.masked, { min: MIN_USERS });

export function NoData({ children, i18n = FRENCH }: { children?: React.ReactNode; i18n?: I18n }) {
  return (
    <p className="text-sm text-zinc-600 dark:text-zinc-400">
      {children ?? i18n.format(i18n.t.communityStats.noData, { min: MIN_USERS })}
    </p>
  );
}

function hasData(distribution: Distribution) {
  return distribution.items.length > 0 || distribution.grouped !== null;
}

type Slice = { code: string; label: string; count: number; color: string };

// La couleur suit la catégorie (position dans `codes`), jamais son rang
function slices(distribution: Distribution, codes: readonly string[], i18n: I18n): Slice[] {
  const result: Slice[] = distribution.items.map((item) => ({
    ...item,
    color: `var(--series-${(codes.indexOf(item.code) % 8) + 1})`,
  }));
  if (distribution.grouped !== null) {
    result.push({
      code: "grouped",
      label: i18n.t.communityStats.grouped,
      count: distribution.grouped,
      color: "var(--series-grouped)",
    });
  }
  return result;
}

/** Graphique circulaire (anneau) pour une répartition dont les parts font 100 %. */
export function DonutChart({
  distribution,
  codes,
  label,
  i18n = FRENCH,
}: {
  distribution: Distribution;
  codes: readonly string[];
  label: string;
  i18n?: I18n;
}) {
  if (!hasData(distribution)) return <NoData i18n={i18n} />;
  const parts = slices(distribution, codes, i18n);
  const total = parts.reduce((sum, part) => sum + part.count, 0);
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  // Petit espace entre les parts (couleur de fond), sauf s'il n'y a qu'une part
  const gap = parts.length > 1 ? 1.2 : 0;
  // Début de chaque part le long du cercle (somme des parts précédentes)
  const lengths = parts.map((part) => (part.count / total) * circumference);
  const starts = lengths.map((_, i) => lengths.slice(0, i).reduce((sum, l) => sum + l, 0));

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
      <svg viewBox="0 0 100 100" className="h-40 w-40 shrink-0 -rotate-90" role="img" aria-label={label}>
        {parts.map((part, i) => {
          const dash = Math.max(lengths[i] - gap, 0.5);
          return (
            <circle
              key={part.code}
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke={part.color}
              strokeWidth="16"
              strokeDasharray={`${dash} ${circumference - dash}`}
              strokeDashoffset={-starts[i]}
            >
              <title>
                {i18n.format(i18n.t.communityStats.valueTooltip, {
                  label: part.label,
                  value: `${formatNumber(part.count, i18n)} (${percent(part.count, distribution.base, i18n)})`,
                })}
              </title>
            </circle>
          );
        })}
      </svg>
      <ul className="w-full space-y-1 text-sm">
        {parts.map((part) => (
          <li key={part.code} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <span aria-hidden="true" className="inline-block h-3 w-3 shrink-0 rounded-sm" style={{ background: part.color }} />
              {part.label}
            </span>
            <span className="font-medium whitespace-nowrap tabular-nums">
              {formatNumber(part.count, i18n)} ({percent(part.count, distribution.base, i18n)})
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Barres horizontales pour comparer des catégories (les totaux peuvent dépasser 100 %). */
export function BarChart({ distribution, i18n = FRENCH }: { distribution: Distribution; i18n?: I18n }) {
  if (!hasData(distribution)) return <NoData i18n={i18n} />;
  const rows = slices(distribution, [], i18n);
  const max = Math.max(1, ...rows.map((row) => row.count));
  return (
    <ul className="space-y-3">
      {rows.map((row) => (
        <li
          key={row.code}
          className="text-sm"
          title={i18n.format(i18n.t.communityStats.valueTooltip, { label: row.label, value: formatNumber(row.count, i18n) })}
        >
          <div className="mb-1 flex justify-between gap-2">
            <span>{row.label}</span>
            <span className="font-medium tabular-nums">
              {formatNumber(row.count, i18n)} ({percent(row.count, distribution.base, i18n)})
            </span>
          </div>
          <div className="h-2 rounded bg-zinc-200 dark:bg-zinc-700" aria-hidden="true">
            <div
              className="h-2 rounded"
              style={{
                width: `${(row.count / max) * 100}%`,
                background: row.code === "grouped" ? "var(--series-grouped)" : "var(--series-1)",
              }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

// "2026-11" -> "nov. 2026" (fr) ou "Nov 2026" (en)
export function monthLabel(key: string, i18n: I18n = FRENCH) {
  return formatMonthKey(key, i18n.intlLocale);
}

/** Colonnes mensuelles (évolution dans le temps). Un mois masqué est indiqué en texte. */
export function MonthlyChart({ points, i18n = FRENCH }: { points: MonthPoint[]; i18n?: I18n }) {
  const masked = maskedText(i18n);
  const max = Math.max(1, ...points.map((p) => p.count ?? 0));
  return (
    <ul className="flex items-end gap-1 sm:gap-2" style={{ height: "11rem" }}>
      {points.map(({ month, count }) => (
        <li
          key={month}
          className="flex h-full flex-1 flex-col justify-end text-center text-[10px] sm:text-xs"
          title={i18n.format(i18n.t.communityStats.valueTooltip, {
            label: monthLabel(month, i18n),
            value: count === null ? masked : i18n.plural(i18n.t.communityStats.seizureCount, count),
          })}
        >
          <span className="mb-1 font-medium tabular-nums">
            {count === null ? (
              <>
                <span aria-hidden="true">—</span>
                <span className="sr-only">{masked}</span>
              </>
            ) : (
              formatNumber(count, i18n)
            )}
          </span>
          <div
            aria-hidden="true"
            className="rounded-t"
            style={{
              height: count === null ? "0" : `${(count / max) * 100}%`,
              minHeight: count ? "4px" : "0",
              background: "var(--series-1)",
            }}
          />
          <span className="mt-1 text-zinc-600 dark:text-zinc-400">{monthLabel(month, i18n)}</span>
        </li>
      ))}
    </ul>
  );
}

export function monthlyNote(i18n: I18n = FRENCH) {
  return i18n.format(i18n.t.communityStats.monthlyNote, { min: MIN_USERS });
}

// "2026-T1" -> "1er trimestre 2026" (fr) ou "Q1 2026" (en)
function quarterLabel(key: string, i18n: I18n) {
  const [year, quarter] = key.split("-");
  const n = Number(quarter.replace("T", ""));
  const q = i18n.t.communityStats.quarter;
  return i18n.format(n === 1 ? q.first : q.other, { n, year });
}

/**
 * Évolution d'une répartition par trimestre : tableau des parts (lecture exacte)
 * avec une barre empilée par trimestre.
 */
export function QuarterTable({
  quarters,
  codes,
  labels,
  caption,
  i18n = FRENCH,
}: {
  quarters: QuarterDistribution[];
  codes: readonly string[];
  labels: Record<string, string>;
  caption: string;
  i18n?: I18n;
}) {
  const masked = maskedText(i18n);
  const columns = [...codes, "grouped"].filter((code) =>
    quarters.some(({ distribution: d }) =>
      code === "grouped" ? d?.grouped != null : d?.items.some((item) => item.code === code),
    ),
  );
  if (columns.length === 0) return <NoData i18n={i18n} />;
  const labelOf = (code: string) => (code === "grouped" ? i18n.t.communityStats.grouped : labels[code] ?? code);

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-zinc-200 dark:border-zinc-700">
            <th scope="col" className="py-2 pr-3 font-medium">{i18n.t.communityStats.quarterColumn}</th>
            {columns.map((code) => (
              <th key={code} scope="col" className="py-2 pr-3 font-medium">
                <span className="flex items-center gap-1">
                  <span
                    aria-hidden="true"
                    className="inline-block h-2.5 w-2.5 shrink-0 rounded-sm"
                    style={{
                      background:
                        code === "grouped" ? "var(--series-grouped)" : `var(--series-${(codes.indexOf(code) % 8) + 1})`,
                    }}
                  />
                  {labelOf(code)}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {quarters.map(({ quarter, distribution }) => (
            <tr key={quarter} className="border-b border-zinc-100 dark:border-zinc-800">
              <th scope="row" className="py-2 pr-3 font-normal whitespace-nowrap">{quarterLabel(quarter, i18n)}</th>
              {columns.map((code) => {
                if (!distribution) {
                  return (
                    <td key={code} className="py-2 pr-3 text-zinc-600 dark:text-zinc-400">
                      <span aria-hidden="true">—</span>
                      <span className="sr-only">{masked}</span>
                    </td>
                  );
                }
                const count =
                  code === "grouped"
                    ? distribution.grouped
                    : distribution.items.find((item) => item.code === code)?.count ?? null;
                return (
                  <td key={code} className="py-2 pr-3 tabular-nums">
                    {count === null ? "—" : percent(count, distribution.base, i18n)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-400">
        {i18n.format(i18n.t.communityStats.quarterNote, { min: MIN_USERS })}
      </p>
    </div>
  );
}
