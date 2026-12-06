import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Page } from "@/components/ui/Layout";
import { auth } from "@/features/auth/auth";
import SeizureCalendar from "@/features/calendar/SeizureCalendar";
import { listSeizures } from "@/features/calendar/repository";
import type { CalendarAppointment } from "@/features/calendar/types";
import UpcomingAppointments from "@/features/appointments/UpcomingAppointments";
import { listAppointments } from "@/features/appointments/repository";
import { isUpcoming, localNow } from "@/features/appointments/time";
import ConsentPrompt from "@/features/community-stats/ConsentPrompt";
import { getI18n } from "@/lib/i18n/server";

async function PersonalCalendar() {
  // Cette page dépend de la requête : on arrête le pré-rendu ici.
  await connection();

  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/connexion");

  const today = localNow();
  // Les deux requêtes sont filtrées par l'utilisateur de la session
  const [seizures, appointments] = await Promise.all([
    listSeizures(session.user.id),
    listAppointments(session.user.id),
  ]);

  // Le calendrier ne reçoit que la date, l'heure et le type de chaque rendez-vous
  const calendarAppointments: CalendarAppointment[] = appointments.map(({ date, time, type }) => ({ date, time, type }));
  // Rendez-vous triés par date puis heure : les trois premiers à venir
  const nextAppointments = appointments.filter((a) => isUpcoming(a, today)).slice(0, 3);
  const [year, month] = today.date.split("-").map(Number);

  return (
    <div className="space-y-6">
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <SeizureCalendar
          key={session.user.id}
          mode="personal"
          initialSeizures={seizures}
          appointments={calendarAppointments}
          today={today.date}
          initialYear={year}
          initialMonth={month - 1}
        />
        <UpcomingAppointments appointments={nextAppointments} />
      </div>
      {/* Demande de participation aux statistiques globales, tant qu'elle est sans réponse */}
      <ConsentPrompt userId={session.user.id} />
    </div>
  );
}

export default async function CalendrierPage() {
  const { t } = await getI18n();
  return (
    <Page width="xl" title={t.calendar.pageTitle}>
      <Suspense fallback={<p role="status" className="text-ink-muted">{t.calendar.loading}</p>}>
        <PersonalCalendar />
      </Suspense>
    </Page>
  );
}
