import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/features/auth/auth";
import { listSeizures } from "@/features/calendar/repository";
import Link from "next/link";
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
        <Link href="/statistiques-globales" className="underline">
          {t.stats.communityLink}
        </Link>
      </p>
    </>
  );
}

export default async function StatistiquesPage() {
  const { t } = await getI18n();
  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 px-4 py-10">
      <h1 className="text-3xl font-bold">{t.stats.title}</h1>
      <Suspense fallback={<p>{t.common.loading}</p>}>
        <PersonalStats />
      </Suspense>
    </div>
  );
}