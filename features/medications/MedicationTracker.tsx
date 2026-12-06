"use client";

import { useEffect, useState } from "react";
import Dialog from "@/components/ui/Dialog";
import { localNow } from "@/features/appointments/time";
import type { LocalNow } from "@/features/appointments/types";
import {
  addMedication,
  cancelIntake,
  deleteMedication,
  recordIntake,
  setMedicationArchived,
  updateMedication,
} from "@/features/medications/actions";
import { describePeriod, describeSchedule, formatDose, formatRecordedAt } from "@/features/medications/format";
import MedicationForm from "@/features/medications/MedicationForm";
import { reminderOffsetLabel } from "@/features/medications/options";
import { doseKey, dosesOn, dueReminders, intakeKey, isWithinPeriod, nextDoses } from "@/features/medications/schedule";
import type { MedicationInput } from "@/features/medications/schemas";
import type { IntakeStatus, Medication, MedicationIntake, ScheduledDose } from "@/features/medications/types";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { formatDateKey } from "@/lib/i18n/dates";

type Props = {
  initialMedications: Medication[];
  /** Prises enregistrées sur la période de l'historique. */
  initialIntakes: MedicationIntake[];
  /** Date et heure de référence calculées par le serveur (rendu déterministe). */
  now: LocalNow;
  /** Nombre de jours couverts par l'historique. */
  historyDays: number;
};

type FormState = { mode: "add" } | { mode: "edit"; medication: Medication };

const BUTTON = "rounded border px-3 py-1 text-sm hover:bg-zinc-100 disabled:opacity-50 dark:hover:bg-zinc-800";
const LINK = "text-blue-700 hover:underline dark:text-blue-400";

function emptyInput(today: string): MedicationInput {
  return {
    name: "",
    dose: "",
    doseUnit: "mg",
    frequency: "daily",
    weekDays: [],
    times: ["08:00"],
    startDate: today,
    endDate: "",
    instructions: "",
    remindersEnabled: false,
    reminderMinutesBefore: 0,
  };
}

// Champs modifiables d'un traitement existant
function toInput(medication: Medication): MedicationInput {
  return {
    name: medication.name,
    dose: medication.dose.replace(".", ","),
    doseUnit: medication.doseUnit,
    frequency: medication.frequency,
    weekDays: medication.weekDays,
    times: medication.times.length > 0 ? medication.times : ["08:00"],
    startDate: medication.startDate,
    endDate: medication.endDate ?? "",
    instructions: medication.instructions,
    remindersEnabled: medication.remindersEnabled,
    reminderMinutesBefore: medication.reminderMinutesBefore,
  };
}

// Icône décorative + libellé : le statut n'est jamais transmis par la couleur seule
function StatusLabel({ status }: { status: IntakeStatus }) {
  const { t } = useI18n();
  return (
    <span className={status === "taken" ? "text-green-700 dark:text-green-400" : "text-amber-700 dark:text-amber-400"}>
      <span aria-hidden="true">{status === "taken" ? "✓ " : "✗ "}</span>
      {t.medications.status[status]}
    </span>
  );
}

export default function MedicationTracker({ initialMedications, initialIntakes, now: initialNow, historyDays }: Props) {
  const i18n = useI18n();
  const { t, format, intlLocale, error: translateError } = i18n;
  const md = t.medications;
  const formatDate = (key: string) => formatDateKey(key, intlLocale);
  const [medications, setMedications] = useState<Medication[]>(initialMedications);
  const [intakes, setIntakes] = useState<MedicationIntake[]>(initialIntakes);
  const [now, setNow] = useState<LocalNow>(initialNow);
  const [form, setForm] = useState<FormState | null>(null);
  const [toDelete, setToDelete] = useState<Medication | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");

  // L'heure avance tant que la page est ouverte : les rappels apparaissent à l'heure prévue.
  // Le premier rendu utilise l'instant du serveur (pas d'écart d'hydratation).
  useEffect(() => {
    const timer = setInterval(() => setNow(localNow()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const active = medications.filter((m) => !m.archived);
  const archived = medications.filter((m) => m.archived);
  const names = new Map(medications.map((m) => [m.id, m]));
  const recorded = new Map(intakes.map((intake) => [intakeKey(intake), intake]));

  const todayDoses = active
    .flatMap((m) => dosesOn(m, now.date))
    .sort((a, b) => a.time.localeCompare(b.time) || (names.get(a.medicationId)?.name ?? "").localeCompare(names.get(b.medicationId)?.name ?? ""));
  const asNeeded = active.filter((m) => m.frequency === "as_needed" && isWithinPeriod(m, now.date));
  const reminders = dueReminders(active, intakes, now);

  const history = [...intakes].sort(
    (a, b) => b.scheduledDate.localeCompare(a.scheduledDate) || b.scheduledTime.localeCompare(a.scheduledTime),
  );
  const historyDates = [...new Set(history.map((intake) => intake.scheduledDate))];

  function replaceMedication(medication: Medication) {
    setMedications((prev) => prev.map((m) => (m.id === medication.id ? medication : m)));
  }

  // Exécute une écriture en bloquant les boutons concernés et affiche le refus éventuel
  async function run(key: string, action: () => Promise<string | null>) {
    if (busy) return;
    setBusy(key);
    setActionError("");
    try {
      const message = await action();
      if (message) setActionError(translateError(message));
    } catch {
      setActionError(md.actionError);
    } finally {
      setBusy(null);
    }
  }

  function record(medication: Medication, dose: ScheduledDose | null, status: IntakeStatus) {
    const key = dose ? doseKey(dose) : `${medication.id}|si-besoin`;
    return run(key, async () => {
      const result = await recordIntake({ medicationId: medication.id, date: dose?.date, time: dose?.time, status });
      if (!result.ok) return result.error.message;
      // Le serveur remplace l'enregistrement de la même prise : on fait de même ici
      setIntakes((prev) => [...prev.filter((i) => intakeKey(i) !== intakeKey(result.data)), result.data]);
      return null;
    });
  }

  function cancel(intake: MedicationIntake) {
    return run(intake.id, async () => {
      const result = await cancelIntake(intake.id);
      if (!result.ok) return result.error.message;
      setIntakes((prev) => prev.filter((i) => i.id !== intake.id));
      return null;
    });
  }

  function toggleArchive(medication: Medication) {
    return run(medication.id, async () => {
      const result = await setMedicationArchived(medication.id, !medication.archived);
      if (!result.ok) return result.error.message;
      replaceMedication(result.data);
      return null;
    });
  }

  async function handleSubmit(input: MedicationInput): Promise<string | null> {
    if (!form) return null;
    if (form.mode === "edit") {
      const result = await updateMedication(form.medication.id, input);
      if (!result.ok) return translateError(result.error.message);
      replaceMedication(result.data);
    } else {
      const result = await addMedication(input);
      if (!result.ok) return translateError(result.error.message);
      setMedications((prev) => [...prev, result.data].sort((a, b) => a.name.localeCompare(b.name)));
    }
    setForm(null);
    return null;
  }

  async function confirmDelete() {
    if (!toDelete || deleting) return;
    const target = toDelete;
    setDeleting(true);
    setDeleteError("");
    try {
      const result = await deleteMedication(target.id);
      if (!result.ok) return setDeleteError(translateError(result.error.message));
      setMedications((prev) => prev.filter((m) => m.id !== target.id));
      setIntakes((prev) => prev.filter((i) => i.medicationId !== target.id));
      setToDelete(null);
    } catch {
      setDeleteError(md.deleteError);
    } finally {
      setDeleting(false);
    }
  }

  function renderDose(dose: ScheduledDose) {
    const medication = names.get(dose.medicationId);
    if (!medication) return null;
    const key = doseKey(dose);
    const intake = recorded.get(key);
    const label = format(md.doseLabel, { name: medication.name, time: dose.time });
    return (
      <li key={key} className="flex flex-wrap items-center justify-between gap-2 rounded border p-3 text-sm">
        <div>
          <p className="font-medium">{dose.time} · {medication.name}</p>
          <p className="text-zinc-600 dark:text-zinc-400">{formatDose(medication, i18n)}</p>
          {intake ? (
            <p>
              <StatusLabel status={intake.status} />
              <span className="text-xs text-zinc-600 dark:text-zinc-400">
                {" · "}
                {format(md.recordedOn, { date: formatRecordedAt(intake.recordedAt, i18n) })}
              </span>
            </p>
          ) : (
            <p className="text-zinc-600 dark:text-zinc-400">{md.toFill}</p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {intake ? (
            <button type="button" disabled={busy !== null} onClick={() => cancel(intake)} aria-label={format(md.cancelIntakeLabel, { label })} className={BUTTON}>
              {t.common.cancel}
            </button>
          ) : (
            <>
              <button type="button" disabled={busy !== null} onClick={() => record(medication, dose, "taken")} aria-label={format(md.takenLabel, { label })} className={BUTTON}>
                {md.status.taken}
              </button>
              <button type="button" disabled={busy !== null} onClick={() => record(medication, dose, "missed")} aria-label={format(md.missedLabel, { label })} className={BUTTON}>
                {md.status.missed}
              </button>
            </>
          )}
        </div>
      </li>
    );
  }

  function renderMedication(medication: Medication) {
    const upcoming = nextDoses(medication, now);
    const ended = medication.endDate !== null && medication.endDate < now.date;
    return (
      <li key={medication.id} className="rounded border p-3 text-sm">
        <p className="font-medium">{medication.name} · {formatDose(medication, i18n)}</p>
        <p>{describeSchedule(medication, i18n)}</p>
        <p className="text-zinc-600 dark:text-zinc-400">
          {describePeriod(medication, i18n)}
          {ended && !medication.archived ? md.periodEnded : ""}
        </p>
        {medication.instructions && (
          <p className="mt-1 whitespace-pre-line"><span className="font-medium">{md.instructionsPrefix}</span>{medication.instructions}</p>
        )}
        {!medication.archived && medication.frequency !== "as_needed" && (
          <>
            <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
              {format(md.remindersValue, {
                value: medication.remindersEnabled
                  ? reminderOffsetLabel(medication.reminderMinutesBefore, md.reminderOffsets).toLocaleLowerCase(intlLocale)
                  : md.remindersOff,
              })}
            </p>
            {upcoming.length > 0 && (
              <p className="text-xs text-zinc-600 dark:text-zinc-400">
                {format(md.nextDoses, {
                  list: upcoming.map((dose) => format(md.dateAt, { date: formatDate(dose.date), time: dose.time })).join(", "),
                })}
              </p>
            )}
          </>
        )}
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
          {!medication.archived && (
            <button type="button" onClick={() => setForm({ mode: "edit", medication })} aria-label={format(md.editLabel, { name: medication.name })} className={LINK}>
              {t.common.edit}
            </button>
          )}
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => toggleArchive(medication)}
            aria-label={format(medication.archived ? md.reactivateLabel : md.archiveLabel, { name: medication.name })}
            className={`${LINK} disabled:opacity-50`}
          >
            {medication.archived ? md.reactivate : md.archive}
          </button>
          <button
            type="button"
            onClick={() => {
              setDeleteError("");
              setToDelete(medication);
            }}
            aria-label={format(md.deleteLabel, { name: medication.name })}
            className="text-red-600 hover:underline dark:text-red-400"
          >
            {t.common.delete}
          </button>
        </div>
      </li>
    );
  }

  return (
    <div className="w-full max-w-5xl space-y-8">
      <div aria-live="polite">
        {reminders.length > 0 && (
          <section aria-labelledby="rappels" className="rounded-lg border-2 border-amber-500 p-4">
            <h2 id="rappels" className="font-semibold">
              <span aria-hidden="true">🔔 </span>
              {format(md.remindersTitle, { count: reminders.length })}
            </h2>
            <ul className="mt-1 list-disc pl-5 text-sm">
              {reminders.map((reminder) => (
                <li key={reminder.key}>
                  {format(md.reminderItem, { time: reminder.time, name: reminder.medicationName })}
                </li>
              ))}
            </ul>
            <p className="mt-1 text-xs">{md.remindersHelp}</p>
          </section>
        )}
      </div>

      {actionError && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{actionError}</p>}

      <section aria-labelledby="prises-du-jour" className="space-y-3">
        <h2 id="prises-du-jour" className="text-xl font-semibold">{format(md.todayTitle, { date: formatDate(now.date) })}</h2>
        {todayDoses.length === 0 && asNeeded.length === 0 ? (
          <p className="text-sm">{md.noDoseToday}</p>
        ) : (
          <ul className="space-y-2">{todayDoses.map(renderDose)}</ul>
        )}
        {asNeeded.length > 0 && (
          <ul className="space-y-2">
            {asNeeded.map((medication) => {
              const taken = intakes.filter((i) => i.medicationId === medication.id && i.scheduledDate === now.date);
              return (
                <li key={medication.id} className="flex flex-wrap items-center justify-between gap-2 rounded border p-3 text-sm">
                  <div>
                    <p className="font-medium">{format(md.asNeededTitle, { name: medication.name })}</p>
                    <p className="text-zinc-600 dark:text-zinc-400">
                      {formatDose(medication, i18n)} ·{" "}
                      {taken.length === 0
                        ? md.noIntakeToday
                        : format(md.intakesAt, { times: taken.map((i) => i.scheduledTime).sort().join(", ") })}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() => record(medication, null, "taken")}
                    aria-label={format(md.recordNowLabel, { name: medication.name })}
                    className={BUTTON}
                  >
                    {md.recordNow}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="traitements-actifs" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="traitements-actifs" className="text-xl font-semibold">{format(md.activeTitle, { count: active.length })}</h2>
          <button type="button" onClick={() => setForm({ mode: "add" })} className="rounded bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700">
            {md.add}
          </button>
        </div>
        {active.length === 0 ? (
          <p className="text-sm">{md.noActive}</p>
        ) : (
          <ul className="grid gap-2 md:grid-cols-2">{active.map(renderMedication)}</ul>
        )}
      </section>

      <section aria-labelledby="historique-prises" className="space-y-3">
        <h2 id="historique-prises" className="text-xl font-semibold">{format(md.historyTitle, { days: historyDays })}</h2>
        {history.length === 0 ? (
          <p className="text-sm">{md.noHistory}</p>
        ) : (
          historyDates.map((date) => (
            <div key={date}>
              <h3 className="font-medium">{formatDate(date)}</h3>
              <ul className="mt-1 space-y-1 text-sm">
                {history
                  .filter((intake) => intake.scheduledDate === date)
                  .map((intake) => {
                    const medication = names.get(intake.medicationId);
                    return (
                      <li key={intake.id} className="flex flex-wrap gap-x-2">
                        <span>{intake.scheduledTime} · {medication?.name ?? md.deletedMedication}</span>
                        <StatusLabel status={intake.status} />
                        <span className="text-xs text-zinc-600 dark:text-zinc-400">
                          {format(md.recordedOn, { date: formatRecordedAt(intake.recordedAt, i18n) })}
                        </span>
                      </li>
                    );
                  })}
              </ul>
            </div>
          ))
        )}
      </section>

      <section aria-labelledby="traitements-archives" className="space-y-3">
        <h2 id="traitements-archives" className="text-xl font-semibold">{format(md.archivedTitle, { count: archived.length })}</h2>
        <p className="text-xs text-zinc-600 dark:text-zinc-400">{md.archivedHelp}</p>
        {archived.length === 0 ? (
          <p className="text-sm">{md.noArchived}</p>
        ) : (
          <ul className="grid gap-2 md:grid-cols-2">{archived.map(renderMedication)}</ul>
        )}
      </section>

      <Dialog
        open={form !== null}
        onClose={() => setForm(null)}
        title={form?.mode === "edit" ? md.editTitle : md.newTitle}
        closeLabel={t.appointments.closeForm}
      >
        {form && (
          <MedicationForm
            // Nouvelle instance à chaque ouverture : les champs repartent des valeurs initiales
            key={form.mode === "edit" ? form.medication.id : "add"}
            initial={form.mode === "edit" ? toInput(form.medication) : emptyInput(now.date)}
            submitLabel={form.mode === "edit" ? t.appointments.saveChanges : md.addSubmit}
            onSubmit={handleSubmit}
            onCancel={() => setForm(null)}
          />
        )}
      </Dialog>

      <Dialog
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        title={md.deleteTitle}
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
            {format(md.deleteText, { name: toDelete.name })}
          </p>
        )}
        {deleteError && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{deleteError}</p>}
      </Dialog>
    </div>
  );
}
