import type { Metadata } from "next";
import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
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
    <section className="flex flex-col items-center gap-6 px-6 py-10">
      <div className="w-full max-w-5xl space-y-2">
        <h1 className="text-3xl font-bold">{t.appointments.title}</h1>
        <p className="text-sm text-zinc-700 dark:text-zinc-300">{t.appointments.intro}</p>
      </div>
      <Suspense fallback={<p className="text-zinc-500 dark:text-zinc-400">{t.appointments.loading}</p>}>
        <PersonalAppointments />
      </Suspense>
    </section>
  );
}
