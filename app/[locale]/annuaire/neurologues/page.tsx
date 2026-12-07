import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Alert } from "@/components/ui/Alert";
import { Card, Panel } from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import Icon from "@/components/ui/Icon";
import { Page } from "@/components/ui/Layout";
import { formatDate } from "@/features/information/format";
import { NEUROLOGIST_DATA } from "@/features/information/neurologists/data";
import NeurologistFiltersForm from "@/features/information/neurologists/NeurologistFiltersForm";
import NeurologistList from "@/features/information/neurologists/NeurologistList";
import RegionList from "@/features/information/neurologists/RegionList";
import RegionMap from "@/features/information/neurologists/RegionMap";
import ResultsPagination from "@/features/information/neurologists/ResultsPagination";
import {
  countByRegion,
  paginate,
  parseFilters,
  RESULTS_ID,
  searchNeurologists,
} from "@/features/information/neurologists/search";
import { getI18n } from "@/lib/i18n/server";
import { rich } from "@/lib/i18n/rich";

const LICENCE_URL = "https://www.etalab.gouv.fr/licence-ouverte-open-licence/";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.information.neurologists.title, description: t.information.neurologists.metaDescription };
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  const { t } = await getI18n();
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="font-medium text-brand-text underline underline-offset-4">
      {children}
      <Icon name="external" className="ml-1 inline align-[-0.125em]" />
      <span className="sr-only">{t.information.newTab}</span>
    </a>
  );
}

// Contenu qui dépend de l'URL (?region=…&departement=…&ville=…&tri=…). Page publique : rien
// n'est enregistré, ni la région choisie ni la recherche.
async function NeurologistsContent({ searchParams }: { searchParams: SearchParams }) {
  const [params, { t, plural, format }] = await Promise.all([searchParams, getI18n()]);
  const n = t.information.neurologists;
  const filters = parseFilters(params);
  const { neurologists } = NEUROLOGIST_DATA;
  const counts = countByRegion(neurologists);
  const region = filters.region;
  const results = searchNeurologists(neurologists, filters);
  const pages = paginate(results, filters.page);

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:items-start">
      <div className="space-y-6">
        <Card padding="sm">
          <RegionMap active={region} counts={counts} />
        </Card>
        <RegionList active={region} counts={counts} />
      </div>

      {region ? (
        <section id={RESULTS_ID} aria-labelledby="resultats-titre" className="scroll-mt-24 space-y-4">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-brand-text">{n.selected}</p>
            <h2 id="resultats-titre" className="text-2xl font-semibold text-ink">
              {n.regions[region]}
            </h2>
            <p className="text-sm text-ink-muted">
              {plural(n.results, results.length)}
              {pages.pageCount > 1 && ` · ${format(n.showing, { first: pages.first, last: pages.last })}`}
            </p>
          </div>
          {counts[region] > 0 && (
            <NeurologistFiltersForm filters={{ ...filters, region }} />
          )}
          {results.length > 0 ? (
            <>
              <NeurologistList neurologists={pages.items} />
              <ResultsPagination filters={filters} page={pages.page} pageCount={pages.pageCount} />
            </>
          ) : (
            <EmptyState icon="mapPin">{counts[region] > 0 ? n.emptyFilters : n.emptyRegion}</EmptyState>
          )}
        </section>
      ) : (
        <div id={RESULTS_ID} className="scroll-mt-24">
          {filters.unknownRegion ? (
            <Alert tone="warning" role="status">
              <p>{n.unknownRegion}</p>
            </Alert>
          ) : (
            <EmptyState icon="mapPin">{n.chooseRegion}</EmptyState>
          )}
        </div>
      )}
    </div>
  );
}

export default async function NeurologuesPage({ searchParams }: { searchParams: SearchParams }) {
  const { t, intlLocale } = await getI18n();
  const n = t.information.neurologists;
  const { extractedAt, sourceUrl } = NEUROLOGIST_DATA;

  return (
    <Page
      width="xl"
      title={n.title}
      intro={n.intro}
      headerExtra={
        <Alert tone="warning" title={n.availabilityTitle}>
          <p>{n.availability}</p>
        </Alert>
      }
    >
      <Suspense fallback={<p role="status" className="text-ink-muted">{t.common.loading}</p>}>
        <NeurologistsContent searchParams={searchParams} />
      </Suspense>

      <Panel id="source-donnees" title={n.sourceTitle} tone="muted" className="text-sm leading-6 text-ink-muted">
        <p>
          {rich(n.source, {
            annuaire: <ExternalLink href={sourceUrl}>{n.sourceLink}</ExternalLink>,
            date: <time dateTime={extractedAt}>{formatDate(extractedAt, intlLocale)}</time>,
            licence: <ExternalLink href={LICENCE_URL}>{n.licence}</ExternalLink>,
          })}
        </p>
        <p>{n.mapSource}</p>
        <p>
          {rich(n.correction, {
            contact: (
              <Link href="/contact" className="font-medium text-brand-text underline underline-offset-4">
                {n.contactLink}
              </Link>
            ),
          })}
        </p>
        <p className="text-xs text-ink-subtle">{n.disclaimer}</p>
      </Panel>
    </Page>
  );
}
