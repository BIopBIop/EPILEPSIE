import type { Metadata } from "next";
import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { auth } from "@/features/auth/auth";
import { prisma } from "@/lib/prisma";
import AppointmentCalendar from "@/features/appointments/AppointmentCalendar";
import { listAppointments } from "@/features/appointments/repository";
import { localNow } from "@/features/appointments/time";

export const metadata: Metadata = {
  title: "Mes rendez-vous",
  description: "Rendez-vous médicaux, historique des consultations et préparation des consultations.",
};

async function PersonalAppointments() {
  // Cette page dépend de la requête : on arrête le pré-rendu ici.
  await connection();

  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/connexion");
  const userId = session.user.id;

  const [appointments, seizures] = await Promise.all([
    listAppointments(userId),
    // Champs utiles au récapitulatif de consultation uniquement
    prisma.seizure.findMany({
      where: { userId },
      select: { date: true, time: true, type: true, trigger: true },
      orderBy: [{ date: "asc" }, { time: "asc" }],
    }),
  ]);

  return (
    <AppointmentCalendar
      key={userId}
      initialAppointments={appointments}
      seizures={seizures}
      now={localNow()}
    />
  );
}

export default function RendezVousPage() {
  return (
    <section className="flex flex-col items-center gap-6 px-6 py-10">
      <div className="w-full max-w-5xl space-y-2">
        <h1 className="text-3xl font-bold">Mes rendez-vous</h1>
        <p className="text-sm text-zinc-700 dark:text-zinc-300">
          Consultations, examens et hospitalisations. Tes rendez-vous sont privés : ils ne sont
          visibles que par toi et ne sont transmis à aucun professionnel de santé.
        </p>
      </div>
      <Suspense fallback={<p className="text-zinc-500">Chargement de tes rendez-vous…</p>}>
        <PersonalAppointments />
      </Suspense>
    </section>
  );
}
