import { Suspense } from "react";
import type { Metadata } from "next";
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
        <p>{i18n.t.communityStats.notComputed}</p>
      )}
    </>
  );
}

export default async function StatistiquesGlobalesPage({ searchParams }: { searchParams: SearchParams }) {
  const { t } = await getI18n();
  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8 sm:py-10">
      <h1 className="text-2xl font-bold sm:text-3xl">{t.communityStats.title}</h1>
      <p className="text-sm">{t.communityStats.intro}</p>
      <Suspense fallback={<p>{t.common.loading}</p>}>
        <GlobalStats searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
