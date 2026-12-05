import Link from "next/link";
import { appointmentTypeOption } from "@/features/appointments/options";
import { formatDate } from "@/features/appointments/time";
import type { Appointment } from "@/features/appointments/types";

// Encadré « Prochains rendez-vous » affiché sur le calendrier personnel.
// Server Component purement visuel : la page charge les rendez-vous de la session.
export default function UpcomingAppointments({ appointments }: { appointments: Appointment[] }) {
  return (
    <section aria-labelledby="prochains-rdv" className="w-full max-w-md rounded-xl border p-4 text-left">
      <h2 id="prochains-rdv" className="mb-3 font-semibold">Prochains rendez-vous</h2>
      {appointments.length === 0 ? (
        <p className="text-sm">Aucun rendez-vous à venir.</p>
      ) : (
        <ul className="space-y-2 text-sm">
          {appointments.map((a) => {
            const option = appointmentTypeOption(a.type);
            return (
              <li key={a.id} className={`rounded border border-l-4 p-2 ${option.accent}`}>
                <p className="font-medium">
                  <span aria-hidden="true">{option.icon} </span>
                  {a.type}
                </p>
                <p>
                  {formatDate(a.date)} à {a.time}
                  {a.professional ? ` · ${a.professional}` : ""}
                </p>
              </li>
            );
          })}
        </ul>
      )}
      <Link href="/rendez-vous" className="mt-3 inline-block text-sm text-blue-700 underline dark:text-blue-400">
        Gérer mes rendez-vous
      </Link>
    </section>
  );
}
