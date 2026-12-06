// components/SeizureCalendar.tsx
"use client";

import { useState } from "react";
import { fakeSeizures } from "@/features/calendar/demo-data";
import type { Seizure } from "@/features/calendar/types";
import {
  formatTriggers,
  SEIZURE_TRIGGERS,
  SEIZURE_TYPES,
  seizureTypeLabel,
  type SeizureTriggerCode,
  type SeizureTypeCode,
} from "@/features/calendar/options";
import { addSeizure, deleteSeizure, updateSeizure } from "@/features/calendar/actions";
import { MAX_NOTES_LENGTH, seizureInputSchema, type SeizureInput } from "@/features/calendar/schemas";
import { toSeizure } from "@/features/calendar/seizure";
import {
  durationFromFields,
  durationLabel,
  durationToFields,
  keepDigits,
  MINUTES_MAX_DIGITS,
  SECONDS_MAX_DIGITS,
} from "@/features/calendar/duration";
import { firstIssueMessage } from "@/lib/action-result";
import { currentTimeZone } from "@/lib/time-zone";
import { dateKey, exportSeizuresPdf } from "@/features/calendar/export-pdf";
import { subtractMonths } from "@/features/calendar/period";
import Dialog from "@/components/ui/Dialog";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { formatDateKey, monthNames, weekdayNamesShort } from "@/lib/i18n/dates";

type Period = "month" | "3m" | "6m" | "all";

type Props = {
  mode?: "demo" | "personal";
  initialSeizures?: Seizure[];
  initialYear?: number;
  initialMonth?: number;
  userName?: string;
};

export default function SeizureCalendar({
  mode = "demo",
  initialSeizures,
  initialYear = 2026,
  initialMonth = 10, // 10 = novembre (utilisé par la démo)
  userName,
}: Props) {
  const isPersonal = mode === "personal";
  const i18n = useI18n();
  const { t, intlLocale, format, plural, error: translateError } = i18n;
  const c = t.calendar;
  const MONTHS = monthNames(intlLocale);
  const DAYS = weekdayNamesShort(intlLocale);
  const formatDate = (key: string) => formatDateKey(key, intlLocale);

  const [seizures, setSeizures] = useState<Seizure[]>(
    isPersonal ? (initialSeizures ?? []) : fakeSeizures
  );
  const [year, setYear] = useState(initialYear);
  const [month, setMonth] = useState(initialMonth);
  const [selected, setSelected] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<Seizure | null>(null); // crise en cours de modification
  const [error, setError] = useState("");

  // Confirmation de suppression
  const [toDelete, setToDelete] = useState<Seizure | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Export PDF
  const [period, setPeriod] = useState<Period>("3m");
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");

  // Champs du formulaire
  const [time, setTime] = useState("12:00");
  const [type, setType] = useState<SeizureTypeCode>(SEIZURE_TYPES[0]);
  // Durée en deux champs numériques : chiffres uniquement, vides = non précisée
  const [durationMinutes, setDurationMinutes] = useState("");
  const [durationSecs, setDurationSecs] = useState("");
  // Aucune case cochée : aucun déclencheur identifié
  const [triggers, setTriggers] = useState<SeizureTriggerCode[]>([]);
  const [notes, setNotes] = useState("");

  const offset = (new Date(year, month, 1).getDay() + 6) % 7; // lundi = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const toKey = (day: number) =>
    `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

  const seizuresOn = (key: string) =>
    seizures
      .filter((s) => s.date === key)
      .sort((a, b) => a.time.localeCompare(b.time));

  const monthPrefix = `${year}-${String(month + 1).padStart(2, "0")}`;
  const monthCount = seizures.filter((s) => s.date.startsWith(monthPrefix)).length;

  function changeMonth(delta: number) {
    const d = new Date(year, month + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
    setSelected(null);
    closeForm();
    setError("");
  }

  function selectDay(key: string) {
    setSelected(key);
    closeForm();
    setError("");
  }

  function openAddForm() {
    setEditing(null);
    setError("");
    setShowForm(true);
  }

  // Pré-remplit le formulaire avec la crise à modifier.
  function startEdit(target: Seizure) {
    setEditing(target);
    setTime(target.time);
    setType(target.type);
    const fields = durationToFields(target.durationSeconds);
    setDurationMinutes(fields.minutes);
    setDurationSecs(fields.seconds);
    setTriggers(target.triggers);
    setNotes(target.notes ?? "");
    setError("");
    setShowForm(true);
  }

  function toggleTrigger(code: SeizureTriggerCode, checked: boolean) {
    setTriggers((prev) => (checked ? [...prev, code] : prev.filter((t) => t !== code)));
  }

  function closeForm() {
    setShowForm(false);
    setEditing(null);
  }

  async function handleSave() {
    if (!selected || saving) return;
    setSaving(true);
    setError("");

    const duration = durationFromFields(durationMinutes, durationSecs);
    if (!duration.ok) {
      setError(translateError(duration.message));
      setSaving(false);
      return;
    }
    const input: SeizureInput = {
      date: selected,
      time,
      // Une crise modifiée garde le fuseau de sa saisie ; une nouvelle crise prend celui du navigateur
      timeZone: editing?.timeZone ?? currentTimeZone(),
      type,
      durationSeconds: duration.seconds,
      triggers,
      notes,
    };
    // Même schéma que le serveur : erreur affichée sans aller-retour
    const parsed = seizureInputSchema.safeParse(input);
    if (!parsed.success) {
      setError(translateError(firstIssueMessage(parsed.error)));
      setSaving(false);
      return;
    }
    const normalized: Seizure = toSeizure(parsed.data);

    try {
      if (editing) {
        const target = editing;
        let updated: Seizure = normalized;
        if (isPersonal && target.id) {
          const result = await updateSeizure(target.id, input);
          // Refus (session, validation, crise introuvable, limite…) : formulaire gardé ouvert
          if (!result.ok) return setError(translateError(result.error.message));
          updated = result.data;
        }
        setSeizures((prev) => prev.map((s) => (s === target ? updated : s)));
      } else if (isPersonal) {
        const result = await addSeizure(input);
        if (!result.ok) return setError(translateError(result.error.message));
        setSeizures((prev) => [...prev, result.data]);
      } else {
        setSeizures((prev) => [...prev, normalized]);
      }
      setDurationMinutes("");
      setDurationSecs("");
      setNotes("");
      closeForm();
    } catch {
      // Erreur réseau : l'action n'a pas pu répondre
      setError(c.saveError);
    } finally {
      setSaving(false);
    }
  }

  // Ouvre la fenêtre de confirmation ; la suppression réelle se fait dans confirmDelete.
  function handleDelete(target: Seizure) {
    setError("");
    setToDelete(target);
  }

  async function confirmDelete() {
    if (!toDelete || deleting) return;
    const target = toDelete;
    setDeleting(true);

    try {
      if (isPersonal && target.id) {
        const result = await deleteSeizure(target.id);
        if (!result.ok) return setError(translateError(result.error.message));
      }
      setSeizures((prev) => prev.filter((s) => s !== target));
    } catch {
      setError(c.deleteError);
    } finally {
      setDeleting(false);
      setToDelete(null);
    }
  }

  async function handleExport() {
    if (exporting) return;
    setExportError("");

    let list = seizures;
    let label = c.exportAll;

    if (period === "month") {
      list = seizures.filter((s) => s.date.startsWith(monthPrefix));
      label = `${MONTHS[month]} ${year}`;
    } else if (period === "3m" || period === "6m") {
      const months = period === "3m" ? 3 : 6;
      const now = new Date();
      const fromKey = dateKey(subtractMonths(now, months));
      const untilKey = dateKey(now);
      list = seizures.filter((s) => s.date >= fromKey && s.date <= untilKey);
      label = format(c.exportLastMonths, { months, from: formatDate(fromKey), until: formatDate(untilKey) });
    }

    if (list.length === 0) {
      setExportError(c.exportEmpty);
      return;
    }

    setExporting(true);
    try {
      await exportSeizuresPdf({ seizures: list, userName: userName ?? "", periodLabel: label, i18n });
    } catch {
      setExportError(c.exportError);
    } finally {
      setExporting(false);
    }
  }

  const selectedSeizures = selected ? seizuresOn(selected) : [];

  return (
    <div className="w-full max-w-md rounded-xl border p-4 text-left">
      <div className="mb-1 flex items-center justify-between">
        <button onClick={() => changeMonth(-1)} aria-label={c.previousMonth} className="px-3 py-1">
          ←
        </button>
        <h2 className="font-semibold">
          {MONTHS[month]} {year}
        </h2>
        <button onClick={() => changeMonth(1)} aria-label={c.nextMonth} className="px-3 py-1">
          →
        </button>
      </div>
      <p className="mb-4 text-center text-sm text-gray-500 dark:text-gray-400">
        {plural(c.monthCount, monthCount)}
      </p>

      <div className="grid grid-cols-7 gap-1 text-center text-sm">
        {DAYS.map((d) => (
          <div key={d} className="font-medium text-gray-500 dark:text-gray-400">{d}</div>
        ))}

        {Array.from({ length: offset }).map((_, i) => (
          <div key={`empty-${i}`} />
        ))}

        {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
          const key = toKey(day);
          const count = seizuresOn(key).length;
          return (
            <button
              key={key}
              onClick={() => selectDay(key)}
              className={`rounded py-2 ${
                count > 0
                  ? "bg-red-600 font-semibold text-white"
                  : "hover:bg-gray-200 dark:hover:bg-gray-800"
              } ${selected === key ? "ring-2 ring-blue-500 ring-offset-1" : ""}`}
            >
              {day}
              {count > 0 && <span aria-label={plural(c.dayCount, count)}> ●</span>}
            </button>
          );
        })}
      </div>

      {selected && (
        <div className="mt-4 space-y-2 text-sm">
          {selectedSeizures.length === 0 && <p>{c.noSeizureThatDay}</p>}

          {selectedSeizures.map((s, i) => (
            <div key={s.id ?? i} className="flex items-start justify-between rounded border p-2">
              <div>
                <p className="font-medium">
                  {format(c.typeAt, { type: seizureTypeLabel(s.type, t.seizure), time: s.time })}
                </p>
                <p className="text-gray-500 dark:text-gray-400">
                  {format(c.details, {
                    duration: durationLabel(s.durationSeconds, c.durationNotSpecified),
                    triggers: formatTriggers(s.triggers, t.seizure),
                  })}
                </p>
                {s.notes && (
                  <p className="whitespace-pre-line text-gray-500 dark:text-gray-400">{format(c.notesValue, { notes: s.notes })}</p>
                )}
              </div>
              <div className="flex shrink-0 gap-1">
                <button
                  onClick={() => startEdit(s)}
                  aria-label={c.editThis}
                  className="px-2 text-blue-700 hover:underline dark:text-blue-400"
                >
                  {t.common.edit}
                </button>
                <button
                  onClick={() => handleDelete(s)}
                  aria-label={c.deleteThis}
                  className="px-2 text-red-600 hover:underline dark:text-red-400"
                >
                  {t.common.delete}
                </button>
              </div>
            </div>
          ))}

          {error && <p role="alert" className="text-red-600 dark:text-red-400">{error}</p>}

          {!showForm ? (
            <button
              onClick={openAddForm}
              className="w-full rounded bg-blue-600 py-2 text-white hover:bg-blue-700"
            >
              {c.addSeizure}
            </button>
          ) : (
            <div className="space-y-3 rounded border p-3">
              <p className="font-medium">{editing ? c.editTitle : c.newTitle}</p>

              <label className="block">
                <span className="mb-1 block">{c.time}</span>
                <input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full rounded border bg-transparent p-2"
                />
              </label>

              <label className="block">
                <span className="mb-1 block">{c.type}</span>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as SeizureTypeCode)}
                  className="w-full rounded border bg-transparent p-2"
                >
                  {SEIZURE_TYPES.map((code) => (
                    <option key={code} value={code} className="text-black dark:bg-zinc-900 dark:text-zinc-100">{t.seizure.types[code]}</option>
                  ))}
                </select>
              </label>

              <fieldset>
                <legend className="mb-1">{c.durationLegend}</legend>
                <p id="duration-hint" className="mb-1 text-sm text-gray-500 dark:text-gray-400">
                  {c.durationHint}
                </p>
                <div className="flex gap-2">
                  <label className="flex-1">
                    <span className="mb-1 block">{c.minutes}</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      autoComplete="off"
                      maxLength={MINUTES_MAX_DIGITS}
                      aria-describedby="duration-hint"
                      value={durationMinutes}
                      onChange={(e) => setDurationMinutes(keepDigits(e.target.value, MINUTES_MAX_DIGITS))}
                      className="w-full rounded border bg-transparent p-2"
                    />
                  </label>
                  <label className="flex-1">
                    <span className="mb-1 block">{c.seconds}</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      autoComplete="off"
                      maxLength={SECONDS_MAX_DIGITS}
                      aria-describedby="duration-hint"
                      value={durationSecs}
                      onChange={(e) => setDurationSecs(keepDigits(e.target.value, SECONDS_MAX_DIGITS))}
                      className="w-full rounded border bg-transparent p-2"
                    />
                  </label>
                </div>
              </fieldset>

              <fieldset>
                <legend className="mb-1">{c.triggersLegend}</legend>
                <p id="triggers-hint" className="mb-1 text-sm text-gray-500 dark:text-gray-400">
                  {c.triggersHint}
                </p>
                <div className="grid grid-cols-2 gap-1">
                  {SEIZURE_TRIGGERS.map((code) => (
                    <label key={code} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={triggers.includes(code)}
                        onChange={(e) => toggleTrigger(code, e.target.checked)}
                        aria-describedby="triggers-hint"
                      />
                      {t.seizure.triggers[code]}
                    </label>
                  ))}
                </div>
              </fieldset>

              <label className="block">
                <span className="mb-1 block">{c.notes}</span>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  maxLength={MAX_NOTES_LENGTH}
                  rows={3}
                  className="w-full rounded border bg-transparent p-2"
                />
              </label>

              <div className="flex gap-2">
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex-1 rounded bg-blue-600 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving ? t.common.saving : t.common.save}
                </button>
                <button
                  onClick={closeForm}
                  className="flex-1 rounded border py-2"
                >
                  {t.common.cancel}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {isPersonal && (
        <div className="mt-4 space-y-2 border-t pt-4 text-sm">
          <p className="font-medium">{c.exportTitle}</p>
          <div className="flex gap-2">
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value as Period)}
              aria-label={c.exportPeriod}
              className="flex-1 rounded border bg-transparent p-2"
            >
              <option value="month" className="text-black dark:bg-zinc-900 dark:text-zinc-100">{c.periodMonth}</option>
              <option value="3m" className="text-black dark:bg-zinc-900 dark:text-zinc-100">{c.period3m}</option>
              <option value="6m" className="text-black dark:bg-zinc-900 dark:text-zinc-100">{c.period6m}</option>
              <option value="all" className="text-black dark:bg-zinc-900 dark:text-zinc-100">{c.exportAll}</option>
            </select>
            <button
              onClick={handleExport}
              disabled={exporting}
              className="rounded border px-4 py-2 hover:bg-gray-200 disabled:opacity-50 dark:hover:bg-gray-800"
            >
              {exporting ? c.exporting : c.exportButton}
            </button>
          </div>
          {exportError && <p role="alert" className="text-red-600 dark:text-red-400">{exportError}</p>}
        </div>
      )}

      <Dialog
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        title={c.deleteTitle}
        size="sm"
        closeLabel={c.deleteCancel}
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
            {format(c.deleteText, {
              type: seizureTypeLabel(toDelete.type, t.seizure),
              date: formatDate(toDelete.date),
              time: toDelete.time,
            })}
          </p>
        )}
      </Dialog>

      <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">
        {isPersonal ? c.personalFooter : c.demoFooter}
      </p>
    </div>
  );
}
