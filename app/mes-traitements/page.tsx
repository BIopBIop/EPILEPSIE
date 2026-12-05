import type { Metadata } from "next";
import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { auth } from "@/features/auth/auth";
import { localNow } from "@/features/appointments/time";
import { INTAKE_HISTORY_DAYS } from "@/features/medications/limits";
import MedicationTracker from "@/features/medications/MedicationTracker";
import { listIntakesFrom, listMedications } from "@/features/medications/repository";
import { addDays } from "@/features/medications/schedule";

export const metadata: Metadata = {
  title: "Mes traitements",
  description: "Suivi personnel des traitements et historique des prises.",
};

async function PersonalMedications() {
  // Cette page dépend de la requête : on arrête le pré-rendu ici.
  await connection();

  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/connexion");
  const userId = session.user.id;

  const now = localNow();
  const [medications, intakes] = await Promise.all([
    listMedications(userId),
    listIntakesFrom(userId, addDays(now.date, -(INTAKE_HISTORY_DAYS - 1))),
  ]);

  return (
    <MedicationTracker
      key={userId}
      initialMedications={medications}
      initialIntakes={intakes}
      now={now}
      historyDays={INTAKE_HISTORY_DAYS}
    />
  );
}

export default function MesTraitementsPage() {
  return (
    <section className="flex flex-col items-center gap-6 px-6 py-10">
      <div className="w-full max-w-5xl space-y-2">
        <h1 className="text-3xl font-bold">Mes traitements</h1>
        <p className="text-sm text-zinc-700 dark:text-zinc-300">
          Note tes traitements et tes prises pour en garder une trace. Tes traitements sont privés : ils ne
          sont visibles que par toi et ne sont transmis à aucun professionnel de santé.
        </p>
        <p className="text-sm text-zinc-700 dark:text-zinc-300">
          Ce suivi ne remplace ni ta prescription ni l&apos;avis de ton médecin ou de ton pharmacien : pour
          toute question sur ton traitement, adresse-toi à eux.
        </p>
      </div>
      <Suspense fallback={<p className="text-zinc-500">Chargement de tes traitements…</p>}>
        <PersonalMedications />
      </Suspense>
    </section>
  );
}
