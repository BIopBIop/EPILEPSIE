"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { cardClasses, Panel } from "@/components/ui/Card";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Dialog from "@/components/ui/Dialog";
import EmptyState from "@/components/ui/EmptyState";
import { labelClasses, Textarea } from "@/components/ui/Field";
import MonthCalendar from "@/components/ui/MonthCalendar";
import { cn } from "@/components/ui/cn";
import { addAppointment, deleteAppointment, updateAppointment } from "@/features/appointments/actions";
import AppointmentForm from "@/features/appointments/AppointmentForm";
import {
  APPOINTMENT_TYPES,
  appointmentTypeLabel,
  appointmentTypeOption,
  reminderLabel,
} from "@/features/appointments/options";
import { buildConsultationRecap } from "@/features/appointments/recap";
import type { AppointmentInput } from "@/features/appointments/schemas";
import { isUpcoming, sortKey } from "@/features/appointments/time";
import type { Appointment, LocalNow, RecapSeizure } from "@/features/appointments/types";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { formatDateKey, monthNames } from "@/lib/i18n/dates";

type Props = {
  initialAppointments: Appointment[];
  /** Crises de l'utilisateur, utilisées uniquement pour le récapitulatif de consultation. */
  seizures: RecapSeizure[];
  /** Date et heure de référence calculées par le serveur (rendu déterministe). */
  now: LocalNow;
};

type FormState = { mode: "add"; date: string } | { mode: "edit"; appointment: Appointment };

function emptyInput(date: string): AppointmentInput {
  return {
    date,
    time: "09:00",
    type: APPOINTMENT_TYPES[0],
    professional: "",
    address: "",
    description: "",
    notes: "",
    questions: "",
    observations: "",
    reminder: "none",
  };
}

// Champs modifiables d'un rendez-vous existant (tout sauf l'identifiant)
function toInput(appointment: Appointment): AppointmentInput {
  const { id, ...rest } = appointment;
  void id;
  return rest;
}

const byDate = (a: Appointment, b: Appointment) => sortKey(a).localeCompare(sortKey(b));

export default function AppointmentCalendar({ initialAppointments, seizures, now }: Props) {
  const i18n = useI18n();
  const { t, intlLocale, format, plural, error: translateError } = i18n;
  const ap = t.appointments;
  const MONTHS = monthNames(intlLocale);
  const formatDate = (key: string) => formatDateKey(key, intlLocale);
  const typeLabel = (type: string) => appointmentTypeLabel(type, ap.types);
  const [appointments, setAppointments] = useState<Appointment[]>(initialAppointments);
  const [year, setYear] = useState(Number(now.date.slice(0, 4)));
  const [month, setMonth] = useState(Number(now.date.slice(5, 7)) - 1);
  const [selected, setSelected] = useState<string | null>(null);
  const [form, setForm] = useState<FormState | null>(null);
  const [toDelete, setToDelete] = useState<Appointment | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [recap, setRecap] = useState<{ appointment: Appointment; text: string } | null>(null);
  const [copyStatus, setCopyStatus] = useState("");

  const on = (key: string) => appointments.filter((a) => a.date === key).sort(byDate);

  const upcoming = appointments.filter((a) => isUpcoming(a, now)).sort(byDate);
  const past = appointments.filter((a) => !isUpcoming(a, now)).sort((a, b) => byDate(b, a));

  function changeMonth(delta: number) {
    const d = new Date(year, month + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
    setSelected(null);
  }

  async function handleSubmit(input: AppointmentInput): Promise<string | null> {
    if (!form) return null;
    if (form.mode === "edit") {
      const target = form.appointment;
      const result = await updateAppointment(target.id, input);
      if (!result.ok) return translateError(result.error.message);
      setAppointments((prev) => prev.map((a) => (a.id === target.id ? result.data : a)));
    } else {
      const result = await addAppointment(input);
      if (!result.ok) return translateError(result.error.message);
      setAppointments((prev) => [...prev, result.data]);
    }
    setSelected(input.date);
    setForm(null);
    return null;
  }

  async function confirmDelete() {
    if (!toDelete || deleting) return;
    const target = toDelete;
    setDeleting(true);
    setDeleteError("");
    try {
      const result = await deleteAppointment(target.id);
      if (!result.ok) return setDeleteError(translateError(result.error.message));
      setAppointments((prev) => prev.filter((a) => a.id !== target.id));
      setToDelete(null);
    } catch {
      setDeleteError(ap.deleteError);
    } finally {
      setDeleting(false);
    }
  }

  function openRecap(appointment: Appointment) {
    setCopyStatus("");
    setRecap({
      appointment,
      text: buildConsultationRecap({ appointment, appointments, seizures, now, i18n }),
    });
  }

  async function copyRecap() {
    if (!recap) return;
    try {
      await navigator.clipboard.writeText(recap.text);
      setCopyStatus(ap.copied);
    } catch {
      setCopyStatus(ap.copyFailed);
    }
  }

  function renderCard(a: Appointment) {
    const option = appointmentTypeOption(a.type);
    const label = format(ap.cardLabel, { type: typeLabel(a.type), date: formatDate(a.date), time: a.time });
    return (
      <li key={a.id} className={cn("rounded-xl border border-l-4 border-line bg-surface p-4 text-sm", option.accent)}>
        <p className="font-semibold text-ink">
          <span aria-hidden="true">{option.icon} </span>
          {format(ap.cardTitle, { type: typeLabel(a.type), date: formatDate(a.date), time: a.time })}
        </p>
        <div className="mt-1 space-y-1 text-ink-muted">
          {a.professional && <p className="text-ink">{a.professional}</p>}
          {a.address && <p>{a.address}</p>}
          {a.description && <p>{a.description}</p>}
          {a.notes && <p className="whitespace-pre-line"><span className="font-medium text-ink">{ap.notesPrefix}</span>{a.notes}</p>}
          {a.questions && <p className="whitespace-pre-line"><span className="font-medium text-ink">{ap.questionsPrefix}</span>{a.questions}</p>}
          {a.observations && (
            <p className="whitespace-pre-line"><span className="font-medium text-ink">{ap.observationsPrefix}</span>{a.observations}</p>
          )}
          {isUpcoming(a, now) && (
            <p className="text-xs text-ink-subtle">
              {format(ap.reminderValue, { reminder: reminderLabel(a.reminder, ap.reminders) })}
            </p>
          )}
        </div>
        <div className="mt-3 flex flex-wrap gap-1">
          <Button
            variant="ghost"
            size="sm"
            icon="pencil"
            onClick={() => setForm({ mode: "edit", appointment: a })}
            aria-label={format(ap.editLabel, { label })}
          >
            {t.common.edit}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            icon="copy"
            onClick={() => openRecap(a)}
            aria-label={format(ap.prepareLabel, { label })}
          >
            {ap.prepare}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            icon="trash"
            onClick={() => {
              setDeleteError("");
              setToDelete(a);
            }}
            aria-label={format(ap.deleteLabel, { label })}
            className="text-danger-text hover:text-danger-text"
          >
            {t.common.delete}
          </Button>
        </div>
      </li>
    );
  }

  const selectedAppointments = selected ? on(selected) : [];

  // Nom accessible et contour d'un jour : violet pour un rendez-vous à venir, gris s'il est passé
  function dayInfo(key: string) {
    const list = on(key);
    const [, m, d] = key.split("-").map(Number);
    const dayName = format(ap.dayName, { day: d, month: MONTHS[m - 1] });
    if (list.length === 0) return { label: dayName };
    return {
      label: format(ap.dayWithCount, { day: dayName, count: plural(ap.count, list.length) }),
      outline: key >= now.date ? ("brand" as const) : ("muted" as const),
    };
  }

  return (
    <div className="grid w-full items-start gap-6 lg:grid-cols-[minmax(0,30rem)_1fr]">
      <div className={cardClasses()}>
        <MonthCalendar
          year={year}
          month={month}
          intlLocale={intlLocale}
          onMonthChange={changeMonth}
          previousLabel={t.calendar.previousMonth}
          nextLabel={t.calendar.nextMonth}
          selected={selected}
          onSelect={setSelected}
          getDay={dayInfo}
          today={now.date}
        />
        <p className="mt-4 text-xs text-ink-muted">{ap.legend}</p>

        {selected && (
          <div className="mt-5 space-y-3 rounded-2xl bg-surface-muted p-4">
            <h3 className="text-sm font-semibold text-ink">{format(ap.onDate, { date: formatDate(selected) })}</h3>
            {selectedAppointments.length === 0 ? (
              <p className="text-sm text-ink-muted">{ap.noneThatDay}</p>
            ) : (
              <ul className="space-y-2">{selectedAppointments.map(renderCard)}</ul>
            )}
            <Button block onClick={() => setForm({ mode: "add", date: selected })}>
              {ap.addThatDay}
            </Button>
          </div>
        )}
      </div>

      <div className="space-y-6">
        <Button onClick={() => setForm({ mode: "add", date: selected ?? now.date })}>{ap.addNew}</Button>

        <Panel id="rdv-a-venir" title={format(ap.upcomingTitle, { count: upcoming.length })}>
          {upcoming.length === 0 ? (
            <EmptyState icon="calendar">{ap.noUpcoming}</EmptyState>
          ) : (
            <ul className="space-y-3">{upcoming.map(renderCard)}</ul>
          )}
        </Panel>

        <Panel id="rdv-historique" title={format(ap.historyTitle, { count: past.length })}>
          {past.length === 0 ? (
            <EmptyState icon="archive">{ap.noPast}</EmptyState>
          ) : (
            <ul className="space-y-3">{past.map(renderCard)}</ul>
          )}
        </Panel>
      </div>

      <Dialog
        open={form !== null}
        onClose={() => setForm(null)}
        title={form?.mode === "edit" ? ap.editTitle : ap.newTitle}
        closeLabel={ap.closeForm}
      >
        {form && (
          <AppointmentForm
            // Nouvelle instance à chaque ouverture : les champs repartent des valeurs initiales
            key={form.mode === "edit" ? form.appointment.id : `add-${form.date}`}
            initial={form.mode === "edit" ? toInput(form.appointment) : emptyInput(form.date)}
            showObservations={form.mode === "edit"}
            submitLabel={form.mode === "edit" ? ap.saveChanges : ap.addSubmit}
            onSubmit={handleSubmit}
            onCancel={() => setForm(null)}
          />
        )}
      </Dialog>

      <ConfirmDialog
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        title={ap.deleteTitle}
        closeLabel={t.calendar.deleteCancel}
        pending={deleting}
        error={deleteError}
      >
        {toDelete &&
          format(ap.deleteText, { type: typeLabel(toDelete.type), date: formatDate(toDelete.date), time: toDelete.time })}
      </ConfirmDialog>

      <Dialog
        open={recap !== null}
        onClose={() => setRecap(null)}
        title={ap.prepare}
        eyebrow={
          recap
            ? format(ap.recapEyebrow, { type: typeLabel(recap.appointment.type), date: formatDate(recap.appointment.date) })
            : undefined
        }
        closeLabel={ap.closeRecap}
        footer={
          <>
            <Button icon="copy" onClick={copyRecap}>
              {ap.copy}
            </Button>
            <Button variant="secondary" onClick={() => setRecap(null)}>
              {t.common.close}
            </Button>
          </>
        }
      >
        {recap && (
          <>
            <label className="block">
              <span className={labelClasses}>{ap.recapLabel}</span>
              <Textarea
                data-autofocus
                rows={14}
                value={recap.text}
                onChange={(e) => setRecap({ ...recap, text: e.target.value })}
                className="font-mono text-xs"
              />
            </label>
            <p className="text-xs text-ink-muted">{ap.recapHelp}</p>
            {copyStatus && <p role="status" className="text-sm text-ink">{copyStatus}</p>}
          </>
        )}
      </Dialog>
    </div>
  );
}
