import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/features/auth/auth";
import { listSeizures } from "@/features/calendar/repository";
import Link from "next/link";
import StatsDashboard from "@/features/stats/StatsDashboard";
import ConsentPrompt from "@/features/community-stats/ConsentPrompt";

async function PersonalStats() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/connexion");

  const seizures = await listSeizures(session.user.id);

  return (
    <>
      <StatsDashboard seizures={seizures} />
      <ConsentPrompt userId={session.user.id} />
      <p className="text-sm">
        <Link href="/statistiques-globales" className="underline">
          Voir les statistiques globales anonymisées de la communauté
        </Link>
      </p>
    </>
  );
}

export default function StatistiquesPage() {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 px-4 py-10">
      <h1 className="text-3xl font-bold">Mes statistiques</h1>
      <Suspense fallback={<p>Chargement…</p>}>
        <PersonalStats />
      </Suspense>
    </div>
  );
}