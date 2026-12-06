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
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.medications.title, description: t.medications.metaDescription };
}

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

export default async function MesTraitementsPage() {
  const { t } = await getI18n();
  return (
    <section className="flex flex-col items-center gap-6 px-6 py-10">
      <div className="w-full max-w-5xl space-y-2">
        <h1 className="text-3xl font-bold">{t.medications.title}</h1>
        <p className="text-sm text-zinc-700 dark:text-zinc-300">{t.medications.intro}</p>
        <p className="text-sm text-zinc-700 dark:text-zinc-300">{t.medications.disclaimer}</p>
      </div>
      <Suspense fallback={<p className="text-zinc-500 dark:text-zinc-400">{t.medications.loading}</p>}>
        <PersonalMedications />
      </Suspense>
    </section>
  );
}
