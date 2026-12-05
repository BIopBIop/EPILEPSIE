"use client";

import { useState } from "react";
import Dialog from "@/components/ui/Dialog";
import { addAppointment, deleteAppointment, updateAppointment } from "@/features/appointments/actions";
import AppointmentForm from "@/features/appointments/AppointmentForm";
import { APPOINTMENT_TYPES, appointmentTypeOption, reminderLabel } from "@/features/appointments/options";
import { buildConsultationRecap } from "@/features/appointments/recap";
import type { AppointmentInput } from "@/features/appointments/schemas";
import { formatDate, isUpcoming, sortKey } from "@/features/appointments/time";
import type { Appointment, LocalNow, RecapSeizure } from "@/features/appointments/types";

const MONTHS = [
  "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
  "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre",
];
const DAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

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
      if (!result.ok) return result.error.message;
      setAppointments((prev) => prev.map((a) => (a.id === target.id ? result.data : a)));
    } else {
      const result = await addAppointment(input);
      if (!result.ok) return result.error.message;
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
      if (!result.ok) return setDeleteError(result.error.message);
      setAppointments((prev) => prev.filter((a) => a.id !== target.id));
      setToDelete(null);
    } catch {
      setDeleteError("Impossible de supprimer le rendez-vous. Réessaie.");
    } finally {
      setDeleting(false);
    }
  }

  function openRecap(appointment: Appointment) {
    setCopyStatus("");
    setRecap({
      appointment,
      text: buildConsultationRecap({ appointment, appointments, seizures, now }),
    });
  }

  async function copyRecap() {
    if (!recap) return;
    try {
      await navigator.clipboard.writeText(recap.text);
      setCopyStatus("Récapitulatif copié.");
    } catch {
      setCopyStatus("Copie impossible : sélectionne le texte et copie-le manuellement.");
    }
  }

  function renderCard(a: Appointment) {
    const option = appointmentTypeOption(a.type);
    const label = `${a.type} du ${formatDate(a.date)} à ${a.time}`;
    return (
      <li key={a.id} className={`rounded border border-l-4 p-3 text-sm ${option.accent}`}>
        <p className="font-medium">
          <span aria-hidden="true">{option.icon} </span>
          {a.type} · {formatDate(a.date)} à {a.time}
        </p>
        {a.professional && <p>{a.professional}</p>}
        {a.address && <p className="text-zinc-600 dark:text-zinc-400">{a.address}</p>}
        {a.description && <p className="mt-1">{a.description}</p>}
        {a.notes && <p className="mt-1 whitespace-pre-line"><span className="font-medium">Notes : </span>{a.notes}</p>}
        {a.questions && <p className="mt-1 whitespace-pre-line"><span className="font-medium">Questions : </span>{a.questions}</p>}
        {a.observations && (
          <p className="mt-1 whitespace-pre-line"><span className="font-medium">Observations : </span>{a.observations}</p>
        )}
        {isUpcoming(a, now) && (
          <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">Rappel : {reminderLabel(a.reminder)}</p>
        )}
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
          <button
            type="button"
            onClick={() => setForm({ mode: "edit", appointment: a })}
            aria-label={`Modifier le rendez-vous ${label}`}
            className="text-blue-700 hover:underline dark:text-blue-400"
          >
            Modifier
          </button>
          <button
            type="button"
            onClick={() => openRecap(a)}
            aria-label={`Préparer la consultation ${label}`}
            className="text-blue-700 hover:underline dark:text-blue-400"
          >
            Préparer la consultation
          </button>
          <button
            type="button"
            onClick={() => {
              setDeleteError("");
              setToDelete(a);
            }}
            aria-label={`Supprimer le rendez-vous ${label}`}
            className="text-red-600 hover:underline"
          >
            Supprimer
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
          <button type="button" onClick={() => changeMonth(-1)} aria-label="Mois précédent" className="px-3 py-1">
            ←
          </button>
          <h2 className="font-semibold">{MONTHS[month]} {year}</h2>
          <button type="button" onClick={() => changeMonth(1)} aria-label="Mois suivant" className="px-3 py-1">
            →
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-sm">
          {DAYS.map((d) => (
            <div key={d} className="font-medium text-zinc-500">{d}</div>
          ))}
          {Array.from({ length: offset }).map((_, i) => (
            <div key={`empty-${i}`} />
          ))}
          {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
            const key = toKey(day);
            const list = on(key);
            const future = key >= now.date;
            const name =
              list.length > 0
                ? `${day} ${MONTHS[month]} : ${list.length} rendez-vous`
                : `${day} ${MONTHS[month]}`;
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
          Jours en bleu : rendez-vous à venir. Jours en gris : rendez-vous passés. Une icône indique le type.
        </p>

        {selected && (
          <div className="mt-4 space-y-2 border-t pt-4">
            <h3 className="font-medium">Le {formatDate(selected)}</h3>
            {selectedAppointments.length === 0 ? (
              <p className="text-sm">Aucun rendez-vous ce jour-là.</p>
            ) : (
              <ul className="space-y-2">{selectedAppointments.map(renderCard)}</ul>
            )}
            <button
              type="button"
              onClick={() => setForm({ mode: "add", date: selected })}
              className="w-full rounded bg-blue-600 py-2 text-sm text-white hover:bg-blue-700"
            >
              + Ajouter un rendez-vous ce jour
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
          + Nouveau rendez-vous
        </button>

        <section aria-labelledby="rdv-a-venir" className="space-y-3">
          <h2 id="rdv-a-venir" className="text-xl font-semibold">À venir ({upcoming.length})</h2>
          {upcoming.length === 0 ? (
            <p className="text-sm">Aucun rendez-vous à venir.</p>
          ) : (
            <ul className="space-y-2">{upcoming.map(renderCard)}</ul>
          )}
        </section>

        <section aria-labelledby="rdv-historique" className="space-y-3">
          <h2 id="rdv-historique" className="text-xl font-semibold">Historique ({past.length})</h2>
          {past.length === 0 ? (
            <p className="text-sm">Aucun rendez-vous passé.</p>
          ) : (
            <ul className="space-y-2">{past.map(renderCard)}</ul>
          )}
        </section>
      </div>

      <Dialog
        open={form !== null}
        onClose={() => setForm(null)}
        title={form?.mode === "edit" ? "Modifier le rendez-vous" : "Nouveau rendez-vous"}
        closeLabel="Fermer le formulaire"
      >
        {form && (
          <AppointmentForm
            // Nouvelle instance à chaque ouverture : les champs repartent des valeurs initiales
            key={form.mode === "edit" ? form.appointment.id : `add-${form.date}`}
            initial={form.mode === "edit" ? toInput(form.appointment) : emptyInput(form.date)}
            showObservations={form.mode === "edit"}
            submitLabel={form.mode === "edit" ? "Enregistrer les modifications" : "Ajouter le rendez-vous"}
            onSubmit={handleSubmit}
            onCancel={() => setForm(null)}
          />
        )}
      </Dialog>

      <Dialog
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        title="Supprimer ce rendez-vous ?"
        size="sm"
        closeLabel="Annuler la suppression"
        footer={
          <>
            <button
              type="button"
              data-autofocus
              onClick={() => setToDelete(null)}
              className="rounded border border-zinc-300 px-4 py-2 text-sm hover:bg-zinc-100 dark:border-zinc-600 dark:hover:bg-zinc-800"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={confirmDelete}
              disabled={deleting}
              className="rounded bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
            >
              {deleting ? "Suppression…" : "Supprimer"}
            </button>
          </>
        }
      >
        {toDelete && (
          <p className="text-sm">
            {toDelete.type} du {formatDate(toDelete.date)} à {toDelete.time}. Cette action est définitive.
          </p>
        )}
        {deleteError && <p role="alert" className="text-sm text-red-600">{deleteError}</p>}
      </Dialog>

      <Dialog
        open={recap !== null}
        onClose={() => setRecap(null)}
        title="Préparer la consultation"
        eyebrow={recap ? `${recap.appointment.type} du ${formatDate(recap.appointment.date)}` : undefined}
        closeLabel="Fermer le récapitulatif"
        footer={
          <>
            <button
              type="button"
              onClick={copyRecap}
              className="rounded bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700"
            >
              Copier le texte
            </button>
            <button
              type="button"
              onClick={() => setRecap(null)}
              className="rounded border border-zinc-300 px-4 py-2 text-sm hover:bg-zinc-100 dark:border-zinc-600 dark:hover:bg-zinc-800"
            >
              Fermer
            </button>
          </>
        }
      >
        {recap && (
          <>
            <label className="block text-sm">
              <span className="mb-1 block font-medium">Récapitulatif modifiable</span>
              <textarea
                data-autofocus
                rows={14}
                value={recap.text}
                onChange={(e) => setRecap({ ...recap, text: e.target.value })}
                className="w-full rounded border bg-transparent p-2 font-mono text-xs"
              />
            </label>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              Généré à partir de tes crises enregistrées. Relis-le et modifie-le avant de t&apos;en servir :
              il n&apos;est ni enregistré ni envoyé à qui que ce soit, et ne remplace pas un avis médical.
            </p>
            {copyStatus && <p role="status" className="text-sm">{copyStatus}</p>}
          </>
        )}
      </Dialog>
    </div>
  );
}
