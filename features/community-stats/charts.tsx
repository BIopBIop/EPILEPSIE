import { GROUPED_LABEL, MIN_USERS } from "@/features/community-stats/options";
import type { Distribution, MonthPoint, QuarterDistribution } from "@/features/community-stats/types";

// Graphiques des statistiques globales : SVG rendu côté serveur, sans JavaScript.
// Chaque valeur est aussi écrite en texte (légende, liste ou tableau) : l'information ne
// passe jamais par la couleur seule. Les infobulles natives (<title>) donnent la valeur au survol.

const numberFormat = new Intl.NumberFormat("fr-FR");
export const formatNumber = (n: number) => numberFormat.format(n);

export function percent(count: number, base: number): string {
  return base > 0 ? `${Math.round((count / base) * 100)} %` : "—";
}

const MASKED_TEXT = `Masqué (moins de ${MIN_USERS} personnes)`;

export function NoData({ children }: { children?: React.ReactNode }) {
  return (
    <p className="text-sm text-zinc-600 dark:text-zinc-400">
      {children ?? `Pas assez de participants pour afficher cette statistique (moins de ${MIN_USERS} personnes).`}
    </p>
  );
}

function hasData(distribution: Distribution) {
  return distribution.items.length > 0 || distribution.grouped !== null;
}

type Slice = { code: string; label: string; count: number; color: string };

// La couleur suit la catégorie (position dans `codes`), jamais son rang
function slices(distribution: Distribution, codes: readonly string[]): Slice[] {
  const result: Slice[] = distribution.items.map((item) => ({
    ...item,
    color: `var(--series-${(codes.indexOf(item.code) % 8) + 1})`,
  }));
  if (distribution.grouped !== null) {
    result.push({ code: "grouped", label: GROUPED_LABEL, count: distribution.grouped, color: "var(--series-grouped)" });
  }
  return result;
}

/** Graphique circulaire (anneau) pour une répartition dont les parts font 100 %. */
export function DonutChart({
  distribution,
  codes,
  label,
}: {
  distribution: Distribution;
  codes: readonly string[];
  label: string;
}) {
  if (!hasData(distribution)) return <NoData />;
  const parts = slices(distribution, codes);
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
              <title>{`${part.label} : ${formatNumber(part.count)} (${percent(part.count, distribution.base)})`}</title>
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
              {formatNumber(part.count)} ({percent(part.count, distribution.base)})
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Barres horizontales pour comparer des catégories (les totaux peuvent dépasser 100 %). */
export function BarChart({ distribution }: { distribution: Distribution }) {
  if (!hasData(distribution)) return <NoData />;
  const rows = slices(distribution, []);
  const max = Math.max(1, ...rows.map((row) => row.count));
  return (
    <ul className="space-y-3">
      {rows.map((row) => (
        <li key={row.code} className="text-sm" title={`${row.label} : ${formatNumber(row.count)}`}>
          <div className="mb-1 flex justify-between gap-2">
            <span>{row.label}</span>
            <span className="font-medium tabular-nums">
              {formatNumber(row.count)} ({percent(row.count, distribution.base)})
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

const MONTHS_SHORT = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

export function monthLabel(key: string) {
  const [year, month] = key.split("-").map(Number);
  return `${MONTHS_SHORT[month - 1]} ${year}`;
}

/** Colonnes mensuelles (évolution dans le temps). Un mois masqué est indiqué en texte. */
export function MonthlyChart({ points }: { points: MonthPoint[] }) {
  const max = Math.max(1, ...points.map((p) => p.count ?? 0));
  return (
    <ul className="flex items-end gap-1 sm:gap-2" style={{ height: "11rem" }}>
      {points.map(({ month, count }) => (
        <li
          key={month}
          className="flex h-full flex-1 flex-col justify-end text-center text-[10px] sm:text-xs"
          title={`${monthLabel(month)} : ${count === null ? MASKED_TEXT : `${formatNumber(count)} crise(s)`}`}
        >
          <span className="mb-1 font-medium tabular-nums">
            {count === null ? (
              <>
                <span aria-hidden="true">—</span>
                <span className="sr-only">{MASKED_TEXT}</span>
              </>
            ) : (
              formatNumber(count)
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
          <span className="mt-1 text-zinc-600 dark:text-zinc-400">{monthLabel(month)}</span>
        </li>
      ))}
    </ul>
  );
}

export const MONTHLY_NOTE = `« — » : valeur masquée parce qu'elle concerne moins de ${MIN_USERS} personnes, ou pour empêcher de retrouver une valeur masquée par différence.`;

function quarterLabel(key: string) {
  const [year, quarter] = key.split("-");
  return `${quarter.replace("T", "")}e trimestre ${year}`.replace(/^1e/, "1er");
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
}: {
  quarters: QuarterDistribution[];
  codes: readonly string[];
  labels: Record<string, string>;
  caption: string;
}) {
  const columns = [...codes, "grouped"].filter((code) =>
    quarters.some(({ distribution: d }) =>
      code === "grouped" ? d?.grouped != null : d?.items.some((item) => item.code === code),
    ),
  );
  if (columns.length === 0) return <NoData />;
  const labelOf = (code: string) => (code === "grouped" ? GROUPED_LABEL : labels[code] ?? code);

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-zinc-200 dark:border-zinc-700">
            <th scope="col" className="py-2 pr-3 font-medium">Trimestre</th>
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
              <th scope="row" className="py-2 pr-3 font-normal whitespace-nowrap">{quarterLabel(quarter)}</th>
              {columns.map((code) => {
                if (!distribution) {
                  return (
                    <td key={code} className="py-2 pr-3 text-zinc-600 dark:text-zinc-400">
                      <span aria-hidden="true">—</span>
                      <span className="sr-only">{MASKED_TEXT}</span>
                    </td>
                  );
                }
                const count =
                  code === "grouped"
                    ? distribution.grouped
                    : distribution.items.find((item) => item.code === code)?.count ?? null;
                return (
                  <td key={code} className="py-2 pr-3 tabular-nums">
                    {count === null ? "—" : percent(count, distribution.base)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-400">
        « — » : valeur masquée ou regroupée (moins de {MIN_USERS} personnes).
      </p>
    </div>
  );
}
