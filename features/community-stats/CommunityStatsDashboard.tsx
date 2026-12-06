import { Alert } from "@/components/ui/Alert";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card as CardBox, Panel } from "@/components/ui/Card";
import { Field, Select } from "@/components/ui/Field";
import StatCard from "@/components/ui/StatCard";
import Link from "next/link";
import { SEIZURE_TRIGGERS, SEIZURE_TYPES } from "@/features/calendar/options";
import { BarChart, DonutChart, MonthlyChart, NoData, QuarterTable, formatNumber, monthlyNote } from "@/features/community-stats/charts";
import { viewKey } from "@/features/community-stats/compute";
import type { PageFilters } from "@/features/community-stats/filters";
import { AGE_BRACKET_CODES, MIN_USERS, PERIODS } from "@/features/community-stats/options";
import type { CommunityStatsSnapshot, Distribution } from "@/features/community-stats/types";
import { createI18n, type I18n } from "@/lib/i18n/i18n";

// Tableau de bord public des statistiques globales. Server Component : il ne reçoit que
// l'instantané anonymisé, jamais de donnée individuelle.
//
// L'instantané enregistre un libellé français à côté de chaque code. L'affichage repart du
// code (type, déclencheur, tranche d'âge, famille de traitement) pour écrire le libellé dans
// la langue choisie ; les noms de substances (« Lévétiracétam ») restent ceux du catalogue.

const TRIGGER_CODES = [...SEIZURE_TRIGGERS, "NONE"] as const;

// Libellés des codes de l'instantané dans la langue d'affichage
function codeLabels(i18n: I18n): Record<string, string> {
  const { t } = i18n;
  return {
    ...t.seizure.types,
    ...t.seizure.triggers,
    NONE: t.seizure.noTrigger,
    ...t.communityStats.ageBrackets,
    ...t.communityStats.treatmentStatus,
    ...t.communityStats.medicationCategories,
  };
}

// Distribution avec les libellés traduits (le code et les nombres ne changent pas).
// Les codes de substance ne sont pas dans codeLabels : leur libellé enregistré est gardé.
function localize(distribution: Distribution, labels: Record<string, string>, skip = false): Distribution {
  if (skip) return distribution;
  return {
    ...distribution,
    items: distribution.items.map((item) => ({
      ...item,
      label: Object.hasOwn(labels, item.code) ? labels[item.code] : item.label,
    })),
  };
}

// Section titrée du tableau de bord (graphique, tableau)
function Card({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <Panel id={id} title={title}>
      {children}
    </Panel>
  );
}

function FilterForm({ snapshot, filters, i18n }: { snapshot: CommunityStatsSnapshot; filters: PageFilters; i18n: I18n }) {
  const { t } = i18n;
  const cs = t.communityStats;
  // Une option est proposée seulement si sa vue est publiée pour la période choisie
  const available = (age: string, type: string) =>
    Boolean(snapshot.views[`${filters.period}|${age}|${type}` as keyof typeof snapshot.views]);

  return (
    <CardBox as="form" method="get" action="/statistiques-globales" padding="sm" className="grid gap-4 sm:grid-cols-4 sm:items-end">
      <Field label={cs.period}>
        <Select name="periode" defaultValue={filters.period} >
          {PERIODS.map((p) => (
            <option key={p.code} value={p.code}>{cs.periods[p.code]}</option>
          ))}
        </Select>
      </Field>
      <Field label={cs.ageBracket}>
        <Select name="age" defaultValue={filters.age} >
          <option value="all">{cs.allAges}</option>
          {AGE_BRACKET_CODES.map((code) => (
            <option key={code} value={code} disabled={!available(code, "all")}>
              {cs.ageBrackets[code]}
              {available(code, "all") ? "" : cs.tooFew}
            </option>
          ))}
        </Select>
      </Field>
      <Field label={t.calendar.type}>
        <Select name="type" defaultValue={filters.type} >
          <option value="all">{cs.allTypes}</option>
          {SEIZURE_TYPES.map((code) => (
            <option key={code} value={code} disabled={!available("all", code)}>
              {t.seizure.types[code]}
              {available("all", code) ? "" : cs.tooFew}
            </option>
          ))}
        </Select>
      </Field>
      <div className="flex gap-2">
        <Button type="submit">{cs.apply}</Button>
        <ButtonLink href="/statistiques-globales" variant="secondary">
          {cs.reset}
        </ButtonLink>
      </div>
      <p className="text-xs text-ink-muted sm:col-span-4">{cs.oneFilter}</p>
    </CardBox>
  );
}

export default function CommunityStatsDashboard({
  snapshot,
  filters,
  i18n = createI18n("fr"),
}: {
  snapshot: CommunityStatsSnapshot;
  filters: PageFilters;
  // Langue d'affichage, passée par la page (getI18n) ; français par défaut
  i18n?: I18n;
}) {
  const { t, format, plural, intlLocale } = i18n;
  const cs = t.communityStats;
  const labels = codeLabels(i18n);
  const dateTimeFormat = new Intl.DateTimeFormat(intlLocale, {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Europe/Paris",
  });
  const n = (value: number) => formatNumber(value, i18n);
  const computedAt = new Date(snapshot.computedAt);
  const enough = snapshot.contributors >= MIN_USERS;
  const overall = snapshot.views["all|all|all"] ?? null;
  const last30 = snapshot.views["30d|all|all"] ?? null;
  const rawView = snapshot.views[viewKey(filters)] ?? null;
  const view = rawView && {
    ...rawView,
    byType: localize(rawView.byType, labels),
    byTrigger: localize(rawView.byTrigger, labels),
    byAge: localize(rawView.byAge, labels),
  };
  // Évolutions : toujours sur toute la période, avec le même filtre d'âge ou de type
  const trend = snapshot.views[viewKey({ ...filters, period: "all" })] ?? null;
  const periodLabel = cs.periods[filters.period].toLocaleLowerCase(intlLocale);

  return (
    <div className="space-y-6">
      <p className="text-sm text-ink-muted">
        {cs.lastUpdate}{" "}
        <time dateTime={snapshot.computedAt}>{dateTimeFormat.format(computedAt)}</time> {cs.dailyRefresh}
      </p>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label={cs.registeredUsers} value={n(snapshot.registeredUsers)} />
        <StatCard label={cs.contributors} value={n(snapshot.contributors)} hint={cs.contributorsHint} />
        <StatCard label={cs.seizures} value={overall ? n(overall.seizures) : "—"} hint={cs.seizuresHint} />
        <StatCard
          label={cs.last30}
          value={last30 ? n(last30.seizures) : "—"}
          hint={last30 ? undefined : format(cs.last30Masked, { min: MIN_USERS })}
        />
      </div>

      {!enough ? (
        <NoData i18n={i18n}>{format(cs.notEnough, { min: MIN_USERS })}</NoData>
      ) : (
        <>
          <FilterForm snapshot={snapshot} filters={filters} i18n={i18n} />

          {filters.conflict && (
            <Alert tone="warning" role="status">
              {cs.conflict}
            </Alert>
          )}

          {!view ? (
            <NoData i18n={i18n}>{cs.filterTooNarrow}</NoData>
          ) : (
            <>
              <p className="text-sm text-ink">
                {plural(cs.viewSummary, view.seizures, {
                  view: [
                    periodLabel,
                    ...(filters.age !== "all" ? [cs.ageBrackets[filters.age]] : []),
                    ...(filters.type !== "all" ? [t.seizure.types[filters.type]] : []),
                  ].join(", "),
                  users: n(view.users),
                })}
              </p>

              <Card id="evolution" title={cs.monthlyTitle}>
                {trend?.monthly ? (
                  <>
                    <MonthlyChart points={trend.monthly} i18n={i18n} />
                    <p className="text-xs text-ink-muted">{monthlyNote(i18n)}</p>
                  </>
                ) : (
                  <NoData i18n={i18n} />
                )}
              </Card>

              <div className="grid gap-6 lg:grid-cols-2">
                <Card id="types" title={cs.typesTitle}>
                  <DonutChart distribution={view.byType} codes={SEIZURE_TYPES} label={cs.typesTitle} i18n={i18n} />
                </Card>
                <Card id="ages" title={cs.agesTitle}>
                  <BarChart distribution={view.byAge} i18n={i18n} />
                </Card>
              </div>

              <Card id="types-trimestres" title={cs.typesByQuarterTitle}>
                {trend?.typesByQuarter ? (
                  <QuarterTable
                    quarters={trend.typesByQuarter}
                    codes={SEIZURE_TYPES}
                    labels={labels}
                    caption={cs.typesByQuarterCaption}
                    i18n={i18n}
                  />
                ) : (
                  <NoData i18n={i18n} />
                )}
              </Card>

              <Card id="declencheurs" title={cs.triggersTitle}>
                <p className="text-sm text-ink-muted">{cs.triggersHelp}</p>
                <BarChart distribution={view.byTrigger} i18n={i18n} />
                {trend?.triggersByQuarter && (
                  <QuarterTable
                    quarters={trend.triggersByQuarter}
                    codes={TRIGGER_CODES}
                    labels={labels}
                    caption={cs.triggersByQuarterCaption}
                    i18n={i18n}
                  />
                )}
              </Card>
            </>
          )}

          {snapshot.treatments && (
            <Card id="traitements" title={cs.treatmentsTitle}>
              <p className="text-sm text-ink-muted">{cs.treatmentsHelp}</p>
              <div className="grid gap-6 lg:grid-cols-2">
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-ink">{cs.withTreatmentTitle}</h3>
                  <DonutChart
                    distribution={localize(snapshot.treatments.withTreatment, labels)}
                    codes={["WITH", "WITHOUT"]}
                    label={cs.withTreatmentLabel}
                    i18n={i18n}
                  />
                </div>
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-ink">{cs.byCategoryTitle}</h3>
                  <BarChart distribution={localize(snapshot.treatments.byCategory, labels)} i18n={i18n} />
                </div>
              </div>
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-ink">{cs.byMedicationTitle}</h3>
                <BarChart
                  distribution={localize(snapshot.treatments.byMedication, { other: cs.otherMedication })}
                  i18n={i18n}
                />
              </div>
            </Card>
          )}
        </>
      )}

      <section aria-labelledby="methode" className="space-y-2 rounded-2xl bg-surface-muted p-5 text-sm text-ink">
        <h2 id="methode" className="text-lg font-semibold">{cs.methodTitle}</h2>
        <ul className="list-disc space-y-1 pl-5">
          {cs.methodItems.map((item) => (
            <li key={item}>{format(item, { min: MIN_USERS })}</li>
          ))}
        </ul>
        <p>
          {cs.participate}{" "}
          <Link href="/parametres/compte#statistiques-globales" className="font-medium text-brand-text underline underline-offset-4">{cs.accountLink}</Link>.
        </p>
      </section>
    </div>
  );
}
