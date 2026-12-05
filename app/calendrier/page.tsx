import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { auth } from "@/features/auth/auth";
import { prisma } from "@/lib/prisma";
import SeizureCalendar from "@/features/calendar/SeizureCalendar";
import UpcomingAppointments from "@/features/appointments/UpcomingAppointments";
import { listAppointmentsFrom } from "@/features/appointments/repository";
import { isUpcoming, localNow } from "@/features/appointments/time";

async function PersonalCalendar() {
  // Cette page dépend de la requête : on arrête le pré-rendu ici.
  await connection();

  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/connexion");

  const today = localNow();
  const [seizures, nextAppointments] = await Promise.all([
    prisma.seizure.findMany({
      where: { userId: session.user.id },
      select: { id: true, date: true, time: true, type: true, duration: true, durationSeconds: true, trigger: true },
      orderBy: [{ date: "asc" }, { time: "asc" }],
    }),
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
    </>
  );
}

export default function CalendrierPage() {
  return (
    <section className="flex flex-col items-center gap-6 px-6 py-10">
      <h1 className="text-3xl font-bold">Mon calendrier</h1>
      <Suspense fallback={<p className="text-gray-500">Chargement de ton calendrier…</p>}>
        <PersonalCalendar />
      </Suspense>
    </section>
  );
}
