import type { Metadata } from "next";
import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Page } from "@/components/ui/Layout";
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
    <Page
      width="xl"
      title={t.medications.title}
      intro={t.medications.intro}
      headerExtra={<p className="text-sm text-ink-muted">{t.medications.disclaimer}</p>}
    >
      <Suspense fallback={<p role="status" className="text-ink-muted">{t.medications.loading}</p>}>
        <PersonalMedications />
      </Suspense>
    </Page>
  );
}
