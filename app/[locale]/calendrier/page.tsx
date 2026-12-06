import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { auth } from "@/features/auth/auth";
import SeizureCalendar from "@/features/calendar/SeizureCalendar";
import { listSeizures } from "@/features/calendar/repository";
import UpcomingAppointments from "@/features/appointments/UpcomingAppointments";
import { listAppointmentsFrom } from "@/features/appointments/repository";
import { isUpcoming, localNow } from "@/features/appointments/time";
import ConsentPrompt from "@/features/community-stats/ConsentPrompt";
import { getI18n } from "@/lib/i18n/server";

async function PersonalCalendar() {
  // Cette page dépend de la requête : on arrête le pré-rendu ici.
  await connection();

  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/connexion");

  const today = localNow();
  const [seizures, nextAppointments] = await Promise.all([
    listSeizures(session.user.id),
    // Quelques rendez-vous en plus : ceux d'aujourd'hui déjà passés sont retirés ensuite
    listAppointmentsFrom(session.user.id, today.date, 6),
  ]);

  const now = new Date();

  return (
    <>
      <SeizureCalendar
        key={session.user.id}
        mode="personal"
        initialSeizures={seizures}
        initialYear={now.getFullYear()}
        initialMonth={now.getMonth()}
      />
      <UpcomingAppointments
        appointments={nextAppointments.filter((a) => isUpcoming(a, today)).slice(0, 3)}
      />
      {/* Demande de participation aux statistiques globales, tant qu'elle est sans réponse */}
      <ConsentPrompt userId={session.user.id} />
    </>
  );
}

export default async function CalendrierPage() {
  const { t } = await getI18n();
  return (
    <section className="flex flex-col items-center gap-6 px-6 py-10">
      <h1 className="text-3xl font-bold">{t.calendar.pageTitle}</h1>
      <Suspense fallback={<p className="text-gray-500 dark:text-gray-400">{t.calendar.loading}</p>}>
        <PersonalCalendar />
      </Suspense>
    </section>
  );
}
