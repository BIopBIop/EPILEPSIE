import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import Icon from "@/components/ui/Icon";
import { Page } from "@/components/ui/Layout";
import { auth } from "@/features/auth/auth";
import { listSeizures } from "@/features/calendar/repository";
import StatsDashboard from "@/features/stats/StatsDashboard";
import ConsentPrompt from "@/features/community-stats/ConsentPrompt";
import { getI18n } from "@/lib/i18n/server";

async function PersonalStats() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/connexion");

  const [seizures, { t }] = await Promise.all([listSeizures(session.user.id), getI18n()]);

  return (
    <>
      <StatsDashboard seizures={seizures} />
      <ConsentPrompt userId={session.user.id} />
      <p className="text-sm">
        <Link
          href="/statistiques-globales"
          className="inline-flex items-center gap-1.5 font-semibold text-brand-text underline-offset-4 hover:underline"
        >
          {t.stats.communityLink}
          <Icon name="arrowRight" />
        </Link>
      </p>
    </>
  );
}

export default async function StatistiquesPage() {
  const { t } = await getI18n();
  return (
    <Page width="lg" title={t.stats.title}>
      <Suspense fallback={<p role="status" className="text-ink-muted">{t.common.loading}</p>}>
        <PersonalStats />
      </Suspense>
    </Page>
  );
}
