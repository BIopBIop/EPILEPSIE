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
  if (items.length === 0) return <p className="text-sm text-zinc-600 dark:text-zinc-400">{empty}</p>;
  return (
    <ul className="space-y-3">
      {items.map(([label, count]) => (
        <li key={label} className="text-sm">
          <div className="mb-1 flex justify-between gap-2">
            <span>{label}</span>
            <span className="font-medium">
              {count} ({percent.format(count / total)})
            </span>
          </div>
          <div className="h-2 rounded bg-zinc-200 dark:bg-zinc-700" aria-hidden="true">
            <div
              className="h-2 rounded bg-blue-600"
              style={{ width: `${(count / total) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-zinc-200 p-5 dark:border-zinc-700">
      <h2 className="mb-4 text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Figure({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-zinc-200 p-5 dark:border-zinc-700">
      <p className="text-sm text-zinc-600 dark:text-zinc-400">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
      {hint && <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">{hint}</p>}
    </div>
  );
}

export default async function StatsDashboard({ seizures }: { seizures: Seizure[] }) {
  const { t, format, plural, intlLocale } = await getI18n();
  const s = t.stats;
  if (seizures.length === 0) {
    return <p className="text-center">{s.empty}</p>;
  }

  const stats = computeStats(seizures, new Date(), t.seizure);
  const maxMonth = Math.max(1, ...stats.perMonth.map((m) => m.count));

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Figure label={s.total} value={String(stats.total)} />
        <Figure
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
        <Figure
          label={s.sinceLast}
          value={stats.daysSinceLast === null ? "—" : plural(s.days, stats.daysSinceLast)}
        />
      </div>

      <Card title={s.perMonth}>
        <ul className="flex items-end gap-2" style={{ height: "10rem" }}>
          {stats.perMonth.map(({ key, count }) => (
            <li key={key} className="flex h-full flex-1 flex-col justify-end text-center text-xs">
              <span className="mb-1 font-medium">{count}</span>
              <div
                className="rounded-t bg-blue-600"
                style={{ height: `${(count / maxMonth) * 100}%`, minHeight: count ? "4px" : "0" }}
                aria-hidden="true"
              />
              <span className="mt-1 text-zinc-600 dark:text-zinc-400">{formatMonthKey(key, intlLocale)}</span>
            </li>
          ))}
        </ul>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card title={s.byType}>
          <BarList items={stats.byType} total={stats.total} empty={s.noData} intlLocale={intlLocale} />
        </Card>
        <Card title={s.byTrigger}>
          <BarList items={stats.byTrigger} total={stats.total} empty={s.noData} intlLocale={intlLocale} />
        </Card>
      </div>

      <p className="text-xs text-zinc-600 dark:text-zinc-400">
        {s.disclaimer}
      </p>
    </div>
  );
}