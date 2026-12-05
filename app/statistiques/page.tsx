import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/features/auth/auth";
import { listSeizures } from "@/features/calendar/repository";
import StatsDashboard from "@/features/stats/StatsDashboard";

async function PersonalStats() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/connexion");

  const seizures = await listSeizures(session.user.id);

  return <StatsDashboard seizures={seizures} />;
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