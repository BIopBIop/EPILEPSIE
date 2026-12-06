"use client";

import { useEffect, useState } from "react";
import { FormMessage } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Card";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Dialog from "@/components/ui/Dialog";
import EmptyState from "@/components/ui/EmptyState";
import Icon from "@/components/ui/Icon";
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

// Ligne d'une liste (prise du jour, traitement) : carte claire dans un panneau
const ITEM = "rounded-xl border border-line bg-surface-muted p-4 text-sm";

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
    <span className={status === "taken" ? "font-medium text-success-text" : "font-medium text-warning-text"}>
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
      <li key={key} className={`${ITEM} flex flex-wrap items-center justify-between gap-3`}>
        <div className="space-y-0.5">
          <p className="font-semibold text-ink">{dose.time} · {medication.name}</p>
          <p className="text-ink-muted">{formatDose(medication, i18n)}</p>
          {intake ? (
            <p>
              <StatusLabel status={intake.status} />
              <span className="text-xs text-ink-subtle">
                {" · "}
                {format(md.recordedOn, { date: formatRecordedAt(intake.recordedAt, i18n) })}
              </span>
            </p>
          ) : (
            <p className="text-ink-subtle">{md.toFill}</p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {intake ? (
            <Button variant="secondary" size="sm" disabled={busy !== null} onClick={() => cancel(intake)} aria-label={format(md.cancelIntakeLabel, { label })}>
              {t.common.cancel}
            </Button>
          ) : (
            <>
              <Button size="sm" icon="check" disabled={busy !== null} onClick={() => record(medication, dose, "taken")} aria-label={format(md.takenLabel, { label })}>
                {md.status.taken}
              </Button>
              <Button variant="secondary" size="sm" disabled={busy !== null} onClick={() => record(medication, dose, "missed")} aria-label={format(md.missedLabel, { label })}>
                {md.status.missed}
              </Button>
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
      <li key={medication.id} className={`${ITEM} flex flex-col gap-1`}>
        <p className="font-semibold text-ink">{medication.name} · {formatDose(medication, i18n)}</p>
        <p className="text-ink">{describeSchedule(medication, i18n)}</p>
        <p className="text-ink-muted">
          {describePeriod(medication, i18n)}
          {ended && !medication.archived ? md.periodEnded : ""}
        </p>
        {medication.instructions && (
          <p className="whitespace-pre-line text-ink-muted"><span className="font-medium text-ink">{md.instructionsPrefix}</span>{medication.instructions}</p>
        )}
        {!medication.archived && medication.frequency !== "as_needed" && (
          <>
            <p className="text-xs text-ink-subtle">
              {format(md.remindersValue, {
                value: medication.remindersEnabled
                  ? reminderOffsetLabel(medication.reminderMinutesBefore, md.reminderOffsets).toLocaleLowerCase(intlLocale)
                  : md.remindersOff,
              })}
            </p>
            {upcoming.length > 0 && (
              <p className="text-xs text-ink-subtle">
                {format(md.nextDoses, {
                  list: upcoming.map((dose) => format(md.dateAt, { date: formatDate(dose.date), time: dose.time })).join(", "),
                })}
              </p>
            )}
          </>
        )}
        <div className="mt-auto flex flex-wrap gap-1 pt-2">
          {!medication.archived && (
            <Button variant="ghost" size="sm" icon="pencil" onClick={() => setForm({ mode: "edit", medication })} aria-label={format(md.editLabel, { name: medication.name })}>
              {t.common.edit}
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            icon="archive"
            disabled={busy !== null}
            onClick={() => toggleArchive(medication)}
            aria-label={format(medication.archived ? md.reactivateLabel : md.archiveLabel, { name: medication.name })}
          >
            {medication.archived ? md.reactivate : md.archive}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            icon="trash"
            onClick={() => {
              setDeleteError("");
              setToDelete(medication);
            }}
            aria-label={format(md.deleteLabel, { name: medication.name })}
            className="text-danger-text hover:text-danger-text"
          >
            {t.common.delete}
          </Button>
        </div>
      </li>
    );
  }

  return (
    <div className="w-full space-y-6">
      <div aria-live="polite">
        {reminders.length > 0 && (
          <section aria-labelledby="rappels" className="flex gap-3 rounded-2xl border border-warning-line bg-warning-soft p-4 text-sm text-ink">
            <Icon name="bell" className="mt-0.5 text-lg text-warning-text" />
            <div className="space-y-1">
              <h2 id="rappels" className="font-semibold">
                {format(md.remindersTitle, { count: reminders.length })}
              </h2>
              <ul className="list-disc pl-5">
                {reminders.map((reminder) => (
                  <li key={reminder.key}>
                    {format(md.reminderItem, { time: reminder.time, name: reminder.medicationName })}
                  </li>
                ))}
              </ul>
              <p className="text-xs text-ink-muted">{md.remindersHelp}</p>
            </div>
          </section>
        )}
      </div>

      {actionError && <FormMessage tone="error">{actionError}</FormMessage>}

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel id="prises-du-jour" title={format(md.todayTitle, { date: formatDate(now.date) })}>
          {todayDoses.length === 0 && asNeeded.length === 0 ? (
            <EmptyState icon="pill">{md.noDoseToday}</EmptyState>
          ) : (
            <ul className="space-y-2">{todayDoses.map(renderDose)}</ul>
          )}
          {asNeeded.length > 0 && (
            <ul className="space-y-2">
              {asNeeded.map((medication) => {
                const taken = intakes.filter((i) => i.medicationId === medication.id && i.scheduledDate === now.date);
                return (
                  <li key={medication.id} className={`${ITEM} flex flex-wrap items-center justify-between gap-3`}>
                    <div className="space-y-0.5">
                      <p className="font-semibold text-ink">{format(md.asNeededTitle, { name: medication.name })}</p>
                      <p className="text-ink-muted">
                        {formatDose(medication, i18n)} ·{" "}
                        {taken.length === 0
                          ? md.noIntakeToday
                          : format(md.intakesAt, { times: taken.map((i) => i.scheduledTime).sort().join(", ") })}
                      </p>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={busy !== null}
                      onClick={() => record(medication, null, "taken")}
                      aria-label={format(md.recordNowLabel, { name: medication.name })}
                    >
                      {md.recordNow}
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <Panel id="historique-prises" title={format(md.historyTitle, { days: historyDays })}>
          {history.length === 0 ? (
            <EmptyState icon="clock">{md.noHistory}</EmptyState>
          ) : (
            <div className="space-y-4">
              {historyDates.map((date) => (
                <div key={date}>
                  <h3 className="text-sm font-semibold text-ink">{formatDate(date)}</h3>
                  <ul className="mt-1.5 space-y-1 text-sm">
                    {history
                      .filter((intake) => intake.scheduledDate === date)
                      .map((intake) => {
                        const medication = names.get(intake.medicationId);
                        return (
                          <li key={intake.id} className="flex flex-wrap gap-x-2 text-ink">
                            <span>{intake.scheduledTime} · {medication?.name ?? md.deletedMedication}</span>
                            <StatusLabel status={intake.status} />
                            <span className="text-xs text-ink-subtle">
                              {format(md.recordedOn, { date: formatRecordedAt(intake.recordedAt, i18n) })}
                            </span>
                          </li>
                        );
                      })}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>

      <Panel
        id="traitements-actifs"
        title={format(md.activeTitle, { count: active.length })}
        actions={<Button onClick={() => setForm({ mode: "add" })}>{md.add}</Button>}
      >
        {active.length === 0 ? (
          <EmptyState icon="pill">{md.noActive}</EmptyState>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">{active.map(renderMedication)}</ul>
        )}
      </Panel>

      <Panel id="traitements-archives" title={format(md.archivedTitle, { count: archived.length })} description={md.archivedHelp}>
        {archived.length === 0 ? (
          <EmptyState icon="archive">{md.noArchived}</EmptyState>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">{archived.map(renderMedication)}</ul>
        )}
      </Panel>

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

      <ConfirmDialog
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        title={md.deleteTitle}
        closeLabel={t.calendar.deleteCancel}
        pending={deleting}
        error={deleteError}
      >
        {toDelete && format(md.deleteText, { name: toDelete.name })}
      </ConfirmDialog>
    </div>
  );
}
