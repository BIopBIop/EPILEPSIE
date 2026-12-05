import { Suspense } from "react";
import type { Metadata } from "next";
import CommunityStatsDashboard from "@/features/community-stats/CommunityStatsDashboard";
import { parseFilters } from "@/features/community-stats/filters";
import { getLatestSnapshot } from "@/features/community-stats/repository";
import DevStatsTools from "@/features/community-stats/DevStatsTools";
import { isDevLoginEnabled } from "@/features/auth/dev-login-config";

export const metadata: Metadata = {
  title: "Statistiques globales anonymisées",
  description: "Tendances anonymisées des crises déclarées par les utilisateurs qui ont accepté de contribuer.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// Page publique : elle ne lit que le dernier instantané anonymisé, jamais les tables des
// utilisateurs. Les filtres viennent de l'URL et sont limités aux vues publiées.
async function GlobalStats({ searchParams }: { searchParams: SearchParams }) {
  const filters = parseFilters(await searchParams);
  const snapshot = await getLatestSnapshot();
  return (
    <>
      {/* Développement uniquement : données fictives et recalcul immédiat */}
      {isDevLoginEnabled() && <DevStatsTools />}
      {snapshot ? (
        <CommunityStatsDashboard snapshot={snapshot} filters={filters} />
      ) : (
        <p>Les statistiques globales n&apos;ont pas encore été calculées. Reviens demain.</p>
      )}
    </>
  );
}

export default function StatistiquesGlobalesPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8 sm:py-10">
      <h1 className="text-2xl font-bold sm:text-3xl">Statistiques globales anonymisées</h1>
      <p className="text-sm">
        Tendances calculées à partir des données des utilisateurs qui ont accepté de contribuer.
        Ces chiffres sont descriptifs : ils ne constituent pas un avis médical.
      </p>
      <Suspense fallback={<p>Chargement…</p>}>
        <GlobalStats searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
