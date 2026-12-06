import Link from "next/link";
import { appointmentTypeLabel, appointmentTypeOption } from "@/features/appointments/options";
import type { Appointment } from "@/features/appointments/types";
import { getI18n } from "@/lib/i18n/server";
import { formatDateKey } from "@/lib/i18n/dates";

// Encadré « Prochains rendez-vous » affiché sur le calendrier personnel.
// Server Component purement visuel : la page charge les rendez-vous de la session.
export default async function UpcomingAppointments({ appointments }: { appointments: Appointment[] }) {
  const { t, format, intlLocale } = await getI18n();
  const ap = t.appointments;
  return (
    <section aria-labelledby="prochains-rdv" className="w-full max-w-md rounded-xl border p-4 text-left">
      <h2 id="prochains-rdv" className="mb-3 font-semibold">{ap.nextTitle}</h2>
      {appointments.length === 0 ? (
        <p className="text-sm">{ap.noUpcoming}</p>
      ) : (
        <ul className="space-y-2 text-sm">
          {appointments.map((a) => {
            const option = appointmentTypeOption(a.type);
            return (
              <li key={a.id} className={`rounded border border-l-4 p-2 ${option.accent}`}>
                <p className="font-medium">
                  <span aria-hidden="true">{option.icon} </span>
                  {appointmentTypeLabel(a.type, ap.types)}
                </p>
                <p>
                  {format(ap.dateAt, { date: formatDateKey(a.date, intlLocale), time: a.time })}
                  {a.professional ? ` · ${a.professional}` : ""}
                </p>
              </li>
            );
          })}
        </ul>
      )}
      <Link href="/rendez-vous" className="mt-3 inline-block text-sm text-blue-700 underline dark:text-blue-400">
        {ap.manage}
      </Link>
    </section>
  );
}
