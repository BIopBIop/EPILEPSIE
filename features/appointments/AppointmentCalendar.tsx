"use client";

import { useState } from "react";
import Dialog from "@/components/ui/Dialog";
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
import { formatDateKey, monthNames, weekdayNamesShort } from "@/lib/i18n/dates";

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
  const DAYS = weekdayNamesShort(intlLocale);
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

  const offset = (new Date(year, month, 1).getDay() + 6) % 7; // lundi = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const toKey = (day: number) =>
    `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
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
      <li key={a.id} className={`rounded border border-l-4 p-3 text-sm ${option.accent}`}>
        <p className="font-medium">
          <span aria-hidden="true">{option.icon} </span>
          {format(ap.cardTitle, { type: typeLabel(a.type), date: formatDate(a.date), time: a.time })}
        </p>
        {a.professional && <p>{a.professional}</p>}
        {a.address && <p className="text-zinc-600 dark:text-zinc-400">{a.address}</p>}
        {a.description && <p className="mt-1">{a.description}</p>}
        {a.notes && <p className="mt-1 whitespace-pre-line"><span className="font-medium">{ap.notesPrefix}</span>{a.notes}</p>}
        {a.questions && <p className="mt-1 whitespace-pre-line"><span className="font-medium">{ap.questionsPrefix}</span>{a.questions}</p>}
        {a.observations && (
          <p className="mt-1 whitespace-pre-line"><span className="font-medium">{ap.observationsPrefix}</span>{a.observations}</p>
        )}
        {isUpcoming(a, now) && (
          <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
            {format(ap.reminderValue, { reminder: reminderLabel(a.reminder, ap.reminders) })}
          </p>
        )}
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
          <button
            type="button"
            onClick={() => setForm({ mode: "edit", appointment: a })}
            aria-label={format(ap.editLabel, { label })}
            className="text-blue-700 hover:underline dark:text-blue-400"
          >
            {t.common.edit}
          </button>
          <button
            type="button"
            onClick={() => openRecap(a)}
            aria-label={format(ap.prepareLabel, { label })}
            className="text-blue-700 hover:underline dark:text-blue-400"
          >
            {ap.prepare}
          </button>
          <button
            type="button"
            onClick={() => {
              setDeleteError("");
              setToDelete(a);
            }}
            aria-label={format(ap.deleteLabel, { label })}
            className="text-red-600 hover:underline dark:text-red-400"
          >
            {t.common.delete}
          </button>
        </div>
      </li>
    );
  }

  const selectedAppointments = selected ? on(selected) : [];

  return (
    <div className="grid w-full max-w-5xl gap-8 lg:grid-cols-[minmax(0,28rem)_1fr]">
      <div className="rounded-xl border p-4">
        <div className="mb-3 flex items-center justify-between">
          <button type="button" onClick={() => changeMonth(-1)} aria-label={t.calendar.previousMonth} className="px-3 py-1">
            ←
          </button>
          <h2 className="font-semibold">{MONTHS[month]} {year}</h2>
          <button type="button" onClick={() => changeMonth(1)} aria-label={t.calendar.nextMonth} className="px-3 py-1">
            →
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-sm">
          {DAYS.map((d) => (
            <div key={d} className="font-medium text-zinc-500 dark:text-zinc-400">{d}</div>
          ))}
          {Array.from({ length: offset }).map((_, i) => (
            <div key={`empty-${i}`} />
          ))}
          {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
            const key = toKey(day);
            const list = on(key);
            const future = key >= now.date;
            const dayName = format(ap.dayName, { day, month: MONTHS[month] });
            const name =
              list.length > 0 ? format(ap.dayWithCount, { day: dayName, count: plural(ap.count, list.length) }) : dayName;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelected(key)}
                aria-label={name}
                aria-pressed={selected === key}
                className={`flex min-h-12 flex-col items-center rounded py-1 ${
                  list.length > 0
                    ? future
                      ? "bg-blue-100 font-semibold dark:bg-blue-950"
                      : "bg-zinc-200 font-semibold dark:bg-zinc-800"
                    : "hover:bg-zinc-100 dark:hover:bg-zinc-800"
                } ${key === now.date ? "underline" : ""} ${selected === key ? "ring-2 ring-blue-500 ring-offset-1" : ""}`}
              >
                {day}
                {list.length > 0 && (
                  <span aria-hidden="true" className="text-xs leading-none">
                    {list.slice(0, 2).map((a) => appointmentTypeOption(a.type).icon).join("")}
                    {list.length > 2 ? "+" : ""}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-zinc-600 dark:text-zinc-400">
          {ap.legend}
        </p>

        {selected && (
          <div className="mt-4 space-y-2 border-t pt-4">
            <h3 className="font-medium">{format(ap.onDate, { date: formatDate(selected) })}</h3>
            {selectedAppointments.length === 0 ? (
              <p className="text-sm">{ap.noneThatDay}</p>
            ) : (
              <ul className="space-y-2">{selectedAppointments.map(renderCard)}</ul>
            )}
            <button
              type="button"
              onClick={() => setForm({ mode: "add", date: selected })}
              className="w-full rounded bg-blue-600 py-2 text-sm text-white hover:bg-blue-700"
            >
              {ap.addThatDay}
            </button>
          </div>
        )}
      </div>

      <div className="space-y-8">
        <button
          type="button"
          onClick={() => setForm({ mode: "add", date: selected ?? now.date })}
          className="rounded bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700"
        >
          {ap.addNew}
        </button>

        <section aria-labelledby="rdv-a-venir" className="space-y-3">
          <h2 id="rdv-a-venir" className="text-xl font-semibold">{format(ap.upcomingTitle, { count: upcoming.length })}</h2>
          {upcoming.length === 0 ? (
            <p className="text-sm">{ap.noUpcoming}</p>
          ) : (
            <ul className="space-y-2">{upcoming.map(renderCard)}</ul>
          )}
        </section>

        <section aria-labelledby="rdv-historique" className="space-y-3">
          <h2 id="rdv-historique" className="text-xl font-semibold">{format(ap.historyTitle, { count: past.length })}</h2>
          {past.length === 0 ? (
            <p className="text-sm">{ap.noPast}</p>
          ) : (
            <ul className="space-y-2">{past.map(renderCard)}</ul>
          )}
        </section>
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

      <Dialog
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        title={ap.deleteTitle}
        size="sm"
        closeLabel={t.calendar.deleteCancel}
        footer={
          <>
            <button
              type="button"
              data-autofocus
              onClick={() => setToDelete(null)}
              className="rounded border border-zinc-300 px-4 py-2 text-sm hover:bg-zinc-100 dark:border-zinc-600 dark:hover:bg-zinc-800"
            >
              {t.common.cancel}
            </button>
            <button
              type="button"
              onClick={confirmDelete}
              disabled={deleting}
              className="rounded bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
            >
              {deleting ? t.common.deleting : t.common.delete}
            </button>
          </>
        }
      >
        {toDelete && (
          <p className="text-sm">
            {format(ap.deleteText, { type: typeLabel(toDelete.type), date: formatDate(toDelete.date), time: toDelete.time })}
          </p>
        )}
        {deleteError && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{deleteError}</p>}
      </Dialog>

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
            <button
              type="button"
              onClick={copyRecap}
              className="rounded bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700"
            >
              {ap.copy}
            </button>
            <button
              type="button"
              onClick={() => setRecap(null)}
              className="rounded border border-zinc-300 px-4 py-2 text-sm hover:bg-zinc-100 dark:border-zinc-600 dark:hover:bg-zinc-800"
            >
              {t.common.close}
            </button>
          </>
        }
      >
        {recap && (
          <>
            <label className="block text-sm">
              <span className="mb-1 block font-medium">{ap.recapLabel}</span>
              <textarea
                data-autofocus
                rows={14}
                value={recap.text}
                onChange={(e) => setRecap({ ...recap, text: e.target.value })}
                className="w-full rounded border bg-transparent p-2 font-mono text-xs"
              />
            </label>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              {ap.recapHelp}
            </p>
            {copyStatus && <p role="status" className="text-sm">{copyStatus}</p>}
          </>
        )}
      </Dialog>
    </div>
  );
}
