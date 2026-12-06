import type { Metadata } from "next";
import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Page } from "@/components/ui/Layout";
import { auth } from "@/features/auth/auth";
import AppointmentCalendar from "@/features/appointments/AppointmentCalendar";
import { listAppointments } from "@/features/appointments/repository";
import { listSeizures } from "@/features/calendar/repository";
import { localNow } from "@/features/appointments/time";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.appointments.title, description: t.appointments.metaDescription };
}

async function PersonalAppointments() {
  // Cette page dépend de la requête : on arrête le pré-rendu ici.
  await connection();

  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/connexion");
  const userId = session.user.id;

  const [appointments, seizures] = await Promise.all([
    listAppointments(userId),
    listSeizures(userId),
  ]);

  return (
    <AppointmentCalendar
      key={userId}
      initialAppointments={appointments}
      // Champs utiles au récapitulatif de consultation uniquement
      seizures={seizures.map(({ date, time, type, triggers }) => ({ date, time, type, triggers }))}
      now={localNow()}
    />
  );
}

export default async function RendezVousPage() {
  const { t } = await getI18n();
  return (
    <Page width="xl" title={t.appointments.title} intro={t.appointments.intro}>
      <Suspense fallback={<p role="status" className="text-ink-muted">{t.appointments.loading}</p>}>
        <PersonalAppointments />
      </Suspense>
    </Page>
  );
}
