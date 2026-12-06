import Link from "next/link";
import { Panel } from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import Icon from "@/components/ui/Icon";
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
    <Panel id="prochains-rdv" title={ap.nextTitle}>
      {appointments.length === 0 ? (
        <EmptyState icon="calendar">{ap.noUpcoming}</EmptyState>
      ) : (
        <ul className="space-y-2 text-sm">
          {appointments.map((a) => {
            const option = appointmentTypeOption(a.type);
            return (
              <li key={a.id} className={`rounded-xl border border-l-4 border-line bg-surface-muted p-3 ${option.accent}`}>
                <p className="font-semibold text-ink">
                  <span aria-hidden="true">{option.icon} </span>
                  {appointmentTypeLabel(a.type, ap.types)}
                </p>
                <p className="text-ink-muted">
                  {format(ap.dateAt, { date: formatDateKey(a.date, intlLocale), time: a.time })}
                  {a.professional ? ` · ${a.professional}` : ""}
                </p>
              </li>
            );
          })}
        </ul>
      )}
      <Link
        href="/rendez-vous"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-text underline-offset-4 hover:underline"
      >
        {ap.manage}
        <Icon name="arrowRight" />
      </Link>
    </Panel>
  );
}
