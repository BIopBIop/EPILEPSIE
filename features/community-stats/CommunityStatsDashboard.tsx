import Link from "next/link";
import {
  NO_TRIGGER_LABEL,
  SEIZURE_TRIGGERS,
  SEIZURE_TRIGGER_LABELS,
  SEIZURE_TYPES,
  SEIZURE_TYPE_LABELS,
} from "@/features/calendar/options";
import { BarChart, DonutChart, MONTHLY_NOTE, MonthlyChart, NoData, QuarterTable, formatNumber } from "@/features/community-stats/charts";
import { viewKey } from "@/features/community-stats/compute";
import type { PageFilters } from "@/features/community-stats/filters";
import { AGE_BRACKET_CODES, MIN_USERS, PERIODS, ageBracketLabel } from "@/features/community-stats/options";
import type { CommunityStatsSnapshot } from "@/features/community-stats/types";

// Tableau de bord public des statistiques globales. Server Component : il ne reçoit que
// l'instantané anonymisé, jamais de donnée individuelle.

const dateTimeFormat = new Intl.DateTimeFormat("fr-FR", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "Europe/Paris",
});

const TRIGGER_CODES = [...SEIZURE_TRIGGERS, "NONE"] as const;
const TRIGGER_LABELS: Record<string, string> = { ...SEIZURE_TRIGGER_LABELS, NONE: NO_TRIGGER_LABEL };

function Card({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="space-y-4 rounded-xl border border-zinc-200 p-4 sm:p-5 dark:border-zinc-700">
      <h2 id={id} className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Figure({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-700">
      <p className="text-sm text-zinc-600 dark:text-zinc-400">{label}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">{hint}</p>}
    </div>
  );
}

function FilterForm({ snapshot, filters }: { snapshot: CommunityStatsSnapshot; filters: PageFilters }) {
  // Une option est proposée seulement si sa vue est publiée pour la période choisie
  const available = (age: string, type: string) =>
    Boolean(snapshot.views[`${filters.period}|${age}|${type}` as keyof typeof snapshot.views]);
  const selectClass = "w-full rounded border bg-transparent p-2 text-sm dark:bg-zinc-900";

  return (
    <form method="get" action="/statistiques-globales" className="grid gap-3 sm:grid-cols-4 sm:items-end">
      <label className="block text-sm">
        <span className="mb-1 block font-medium">Période</span>
        <select name="periode" defaultValue={filters.period} className={selectClass}>
          {PERIODS.map((p) => (
            <option key={p.code} value={p.code}>{p.label}</option>
          ))}
        </select>
      </label>
      <label className="block text-sm">
        <span className="mb-1 block font-medium">Tranche d&apos;âge</span>
        <select name="age" defaultValue={filters.age} className={selectClass}>
          <option value="all">Toutes</option>
          {AGE_BRACKET_CODES.map((code) => (
            <option key={code} value={code} disabled={!available(code, "all")}>
              {ageBracketLabel(code)}
              {available(code, "all") ? "" : " (effectif insuffisant)"}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm">
        <span className="mb-1 block font-medium">Type de crise</span>
        <select name="type" defaultValue={filters.type} className={selectClass}>
          <option value="all">Tous</option>
          {SEIZURE_TYPES.map((code) => (
            <option key={code} value={code} disabled={!available("all", code)}>
              {SEIZURE_TYPE_LABELS[code]}
              {available("all", code) ? "" : " (effectif insuffisant)"}
            </option>
          ))}
        </select>
      </label>
      <div className="flex gap-2">
        <button type="submit" className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
          Appliquer
        </button>
        <Link href="/statistiques-globales" className="rounded border px-4 py-2 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800">
          Réinitialiser
        </Link>
      </div>
      <p className="text-xs text-zinc-600 dark:text-zinc-400 sm:col-span-4">
        Un seul filtre à la fois entre la tranche d&apos;âge et le type de crise : les croiser
        permettrait d&apos;isoler une personne.
      </p>
    </form>
  );
}

export default function CommunityStatsDashboard({
  snapshot,
  filters,
}: {
  snapshot: CommunityStatsSnapshot;
  filters: PageFilters;
}) {
  const computedAt = new Date(snapshot.computedAt);
  const enough = snapshot.contributors >= MIN_USERS;
  const overall = snapshot.views["all|all|all"] ?? null;
  const last30 = snapshot.views["30d|all|all"] ?? null;
  const view = snapshot.views[viewKey(filters)] ?? null;
  // Évolutions : toujours sur toute la période, avec le même filtre d'âge ou de type
  const trend = snapshot.views[viewKey({ ...filters, period: "all" })] ?? null;
  const periodLabel = PERIODS.find((p) => p.code === filters.period)!.label.toLowerCase();

  return (
    <div className="space-y-6">
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        Dernière actualisation :{" "}
        <time dateTime={snapshot.computedAt}>{dateTimeFormat.format(computedAt)}</time> (recalcul
        automatique chaque jour).
      </p>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Figure label="Utilisateurs inscrits" value={formatNumber(snapshot.registeredUsers)} />
        <Figure
          label="Participants aux statistiques"
          value={formatNumber(snapshot.contributors)}
          hint="Utilisateurs ayant accepté de partager leurs données anonymisées"
        />
        <Figure label="Crises enregistrées" value={overall ? formatNumber(overall.seizures) : "—"} hint="Par les participants" />
        <Figure
          label="Crises des 30 derniers jours"
          value={last30 ? formatNumber(last30.seizures) : "—"}
          hint={last30 ? undefined : `Masqué : moins de ${MIN_USERS} personnes concernées`}
        />
      </div>

      {!enough ? (
        <NoData>
          Les statistiques détaillées s&apos;afficheront quand au moins {MIN_USERS} personnes auront
          accepté de contribuer.
        </NoData>
      ) : (
        <>
          <FilterForm snapshot={snapshot} filters={filters} />

          {filters.conflict && (
            <p role="status" className="rounded border border-amber-600 p-3 text-sm">
              Le filtre par type de crise a été ignoré : il ne peut pas être combiné avec une tranche d&apos;âge.
            </p>
          )}

          {!view ? (
            <NoData>
              Pas assez de personnes concernées pour afficher ce filtre sans risque de les
              reconnaître. Choisis un filtre plus large.
            </NoData>
          ) : (
            <>
              <p className="text-sm">
                Vue affichée : {periodLabel}
                {filters.age !== "all" && `, ${ageBracketLabel(filters.age)}`}
                {filters.type !== "all" && `, ${SEIZURE_TYPE_LABELS[filters.type]}`} —{" "}
                {formatNumber(view.seizures)} crise(s) déclarée(s) par {formatNumber(view.users)} personnes.
              </p>

              <Card id="evolution" title="Évolution du nombre de crises (12 derniers mois)">
                {trend?.monthly ? (
                  <>
                    <MonthlyChart points={trend.monthly} />
                    <p className="text-xs text-zinc-600 dark:text-zinc-400">{MONTHLY_NOTE}</p>
                  </>
                ) : (
                  <NoData />
                )}
              </Card>

              <div className="grid gap-6 lg:grid-cols-2">
                <Card id="types" title="Répartition des types de crises">
                  <DonutChart distribution={view.byType} codes={SEIZURE_TYPES} label="Répartition des types de crises" />
                </Card>
                <Card id="ages" title="Crises par tranche d'âge (âge au moment de la crise)">
                  <BarChart distribution={view.byAge} />
                </Card>
              </div>

              <Card id="types-trimestres" title="Évolution de la répartition des types (par trimestre)">
                {trend?.typesByQuarter ? (
                  <QuarterTable
                    quarters={trend.typesByQuarter}
                    codes={SEIZURE_TYPES}
                    labels={SEIZURE_TYPE_LABELS}
                    caption="Part de chaque type de crise par trimestre"
                  />
                ) : (
                  <NoData />
                )}
              </Card>

              <Card id="declencheurs" title="Facteurs déclencheurs déclarés">
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  Une crise peut avoir plusieurs facteurs : les pourcentages peuvent dépasser 100 % au
                  total. Ce sont des associations déclarées par les utilisateurs : elles ne démontrent
                  aucun lien de cause à effet médical. Pour comparer selon le type de crise, choisis un
                  type dans les filtres.
                </p>
                <BarChart distribution={view.byTrigger} />
                {trend?.triggersByQuarter && (
                  <QuarterTable
                    quarters={trend.triggersByQuarter}
                    codes={TRIGGER_CODES}
                    labels={TRIGGER_LABELS}
                    caption="Part des crises associées à chaque facteur, par trimestre"
                  />
                )}
              </Card>
            </>
          )}

          {snapshot.treatments && (
            <Card id="traitements" title="Traitements en cours déclarés">
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Sur l&apos;ensemble des participants, quels que soient les filtres. Les noms saisis sont
                regroupés par substance active (sans dose) ; un nom non reconnu compte dans « Autre
                traitement ». Les familles sont une présentation simplifiée, pas un avis médical.
              </p>
              <div className="grid gap-6 lg:grid-cols-2">
                <div className="space-y-2">
                  <h3 className="font-medium">Participants avec ou sans traitement</h3>
                  <DonutChart
                    distribution={snapshot.treatments.withTreatment}
                    codes={["WITH", "WITHOUT"]}
                    label="Participants avec ou sans traitement en cours"
                  />
                </div>
                <div className="space-y-2">
                  <h3 className="font-medium">Participants par famille de traitement</h3>
                  <BarChart distribution={snapshot.treatments.byCategory} />
                </div>
              </div>
              <div className="space-y-2">
                <h3 className="font-medium">Médicaments les plus déclarés</h3>
                <BarChart distribution={snapshot.treatments.byMedication} />
              </div>
            </Card>
          )}
        </>
      )}

      <section aria-labelledby="methode" className="space-y-2 text-sm">
        <h2 id="methode" className="text-lg font-semibold">D&apos;où viennent ces chiffres ?</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            Seuls les utilisateurs qui ont accepté explicitement de contribuer sont comptés. Ils
            peuvent retirer leur accord à tout moment ; le retrait s&apos;applique au calcul suivant.
          </li>
          <li>
            Aucun nom, email, identifiant, note ni rendez-vous n&apos;est utilisé. Le calcul ne garde
            que des totaux : aucune donnée individuelle n&apos;est conservée ni publiée.
          </li>
          <li>
            Toute valeur concernant moins de {MIN_USERS} personnes est masquée, ainsi que les
            valeurs qui permettraient de la retrouver par différence. Les filtres trop précis sont
            désactivés.
          </li>
          <li>
            Les crises datées dans le futur sont ignorées. L&apos;âge est calculé à partir de
            l&apos;année de naissance seule (à un an près).
          </li>
          <li>
            Ces statistiques décrivent les déclarations des utilisateurs de l&apos;application : elles
            ne sont pas représentatives de toutes les personnes avec une épilepsie et ne remplacent
            pas un avis médical.
          </li>
        </ul>
        <p>
          Pour participer ou retirer ton accord :{" "}
          <Link href="/parametres/compte#statistiques-globales" className="underline">gestion du compte</Link>.
        </p>
      </section>
    </div>
  );
}
