import { Panel } from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import StatCard from "@/components/ui/StatCard";
import type { Seizure } from "@/features/calendar/types";
import { formatSeconds } from "@/features/calendar/duration";
import { computeStats } from "@/features/stats/stats";
import { getI18n } from "@/lib/i18n/server";
import { formatMonthKey } from "@/lib/i18n/dates";

// Barres horizontales : la valeur est toujours écrite en texte (pas de couleur seule)
function BarList({
  items,
  total,
  empty,
  intlLocale,
}: {
  items: [string, number][];
  total: number;
  empty: string;
  intlLocale: string;
}) {
  const percent = new Intl.NumberFormat(intlLocale, { style: "percent", maximumFractionDigits: 0 });
  if (items.length === 0) return <p className="text-sm text-ink-muted">{empty}</p>;
  return (
    <ul className="space-y-3">
      {items.map(([label, count]) => (
        <li key={label} className="text-sm">
          <div className="mb-1.5 flex justify-between gap-2">
            <span className="text-ink">{label}</span>
            <span className="font-medium tabular-nums text-ink">
              {count} ({percent.format(count / total)})
            </span>
          </div>
          <div className="h-2 rounded-full bg-surface-sunken" aria-hidden="true">
            <div
              className="h-2 rounded-full bg-brand"
              style={{ width: `${(count / total) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

export default async function StatsDashboard({ seizures }: { seizures: Seizure[] }) {
  const { t, format, plural, intlLocale } = await getI18n();
  const s = t.stats;
  if (seizures.length === 0) {
    return <EmptyState icon="chart">{s.empty}</EmptyState>;
  }

  const stats = computeStats(seizures, new Date(), t.seizure);
  const maxMonth = Math.max(1, ...stats.perMonth.map((m) => m.count));

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label={s.total} value={String(stats.total)} />
        <StatCard
          label={s.averageDuration}
          value={
            stats.averageDurationSeconds !== null
              ? formatSeconds(stats.averageDurationSeconds)
              : s.notAvailable
          }
          hint={
            stats.durationsUsed > 0
              ? format(s.durationsUsed, { count: stats.durationsUsed })
              : s.noDuration
          }
        />
        <StatCard
          label={s.sinceLast}
          value={stats.daysSinceLast === null ? "—" : plural(s.days, stats.daysSinceLast)}
        />
      </div>

      <Panel id="stats-par-mois" title={s.perMonth}>
        <ul className="flex items-end gap-2" style={{ height: "10rem" }}>
          {stats.perMonth.map(({ key, count }) => (
            <li key={key} className="flex h-full flex-1 flex-col justify-end text-center text-xs">
              <span className="mb-1 font-medium tabular-nums text-ink">{count}</span>
              <div
                className="rounded-t-md bg-brand"
                style={{ height: `${(count / maxMonth) * 100}%`, minHeight: count ? "4px" : "0" }}
                aria-hidden="true"
              />
              <span className="mt-1 text-ink-muted">{formatMonthKey(key, intlLocale)}</span>
            </li>
          ))}
        </ul>
      </Panel>

      <div className="grid gap-6 md:grid-cols-2">
        <Panel id="stats-par-type" title={s.byType}>
          <BarList items={stats.byType} total={stats.total} empty={s.noData} intlLocale={intlLocale} />
        </Panel>
        <Panel id="stats-par-declencheur" title={s.byTrigger}>
          <BarList items={stats.byTrigger} total={stats.total} empty={s.noData} intlLocale={intlLocale} />
        </Panel>
      </div>

      <p className="text-xs text-ink-subtle">{s.disclaimer}</p>
    </div>
  );
}