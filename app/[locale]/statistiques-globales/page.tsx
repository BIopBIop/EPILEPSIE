import { Suspense } from "react";
import type { Metadata } from "next";
import EmptyState from "@/components/ui/EmptyState";
import { Page } from "@/components/ui/Layout";
import CommunityStatsDashboard from "@/features/community-stats/CommunityStatsDashboard";
import { parseFilters } from "@/features/community-stats/filters";
import { getLatestSnapshot } from "@/features/community-stats/repository";
import DevStatsTools from "@/features/community-stats/DevStatsTools";
import { isDevLoginEnabled } from "@/features/auth/dev-login-config";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.communityStats.title, description: t.communityStats.metaDescription };
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// Page publique : elle ne lit que le dernier instantané anonymisé, jamais les tables des
// utilisateurs. Les filtres viennent de l'URL et sont limités aux vues publiées.
async function GlobalStats({ searchParams }: { searchParams: SearchParams }) {
  const filters = parseFilters(await searchParams);
  const [snapshot, i18n] = await Promise.all([getLatestSnapshot(), getI18n()]);
  return (
    <>
      {/* Développement uniquement : données fictives et recalcul immédiat */}
      {isDevLoginEnabled() && <DevStatsTools />}
      {snapshot ? (
        <CommunityStatsDashboard snapshot={snapshot} filters={filters} i18n={i18n} />
      ) : (
        <EmptyState icon="pie">{i18n.t.communityStats.notComputed}</EmptyState>
      )}
    </>
  );
}

export default async function StatistiquesGlobalesPage({ searchParams }: { searchParams: SearchParams }) {
  const { t } = await getI18n();
  return (
    <Page width="lg" title={t.communityStats.title} intro={t.communityStats.intro}>
      <Suspense fallback={<p role="status" className="text-ink-muted">{t.common.loading}</p>}>
        <GlobalStats searchParams={searchParams} />
      </Suspense>
    </Page>
  );
}
