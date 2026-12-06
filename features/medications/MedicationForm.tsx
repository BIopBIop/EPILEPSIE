"use client";

import { useId, useState } from "react";
import { firstIssueMessage } from "@/lib/action-result";
import {
  DOSE_UNITS,
  FREQUENCY_OPTIONS,
  REMINDER_OFFSET_OPTIONS,
  WEEKDAY_OPTIONS,
} from "@/features/medications/options";
import {
  MAX_TIMES_PER_DAY,
  MEDICATION_TEXT_LIMITS,
  medicationInputSchema,
  type MedicationInput,
} from "@/features/medications/schemas";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { weekdayNamesLong } from "@/lib/i18n/dates";

type Props = {
  initial: MedicationInput;
  submitLabel: string;
  /** Renvoie un message d'erreur à afficher, ou null si l'enregistrement a réussi. */
  onSubmit: (input: MedicationInput) => Promise<string | null>;
  onCancel: () => void;
};

const FIELD = "w-full rounded border bg-transparent p-2";
const HINT = "mt-1 block text-xs text-zinc-600 dark:text-zinc-400";

// Formulaire d'ajout ou de modification d'un traitement, validé avec le même schéma
// que le serveur avant l'envoi.
export default function MedicationForm({ initial, submitLabel, onSubmit, onCancel }: Props) {
  const { t, format, intlLocale, error: translateError } = useI18n();
  const f = t.medications.form;
  // Noms des jours avec majuscule, pour les cases à cocher : "Lundi", "Monday"
  const dayNames = weekdayNamesLong(intlLocale).map((name) => name.charAt(0).toLocaleUpperCase(intlLocale) + name.slice(1));
  const [values, setValues] = useState<MedicationInput>(initial);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const errorId = useId();

  function set<K extends keyof MedicationInput>(key: K, value: MedicationInput[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  function setTime(index: number, value: string) {
    set("times", values.times.map((time, i) => (i === index ? value : time)));
  }

  function toggleDay(day: number) {
    set("weekDays", values.weekDays.includes(day) ? values.weekDays.filter((d) => d !== day) : [...values.weekDays, day]);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (saving) return;
    setError("");

    const parsed = medicationInputSchema.safeParse(values);
    if (!parsed.success) return setError(translateError(firstIssueMessage(parsed.error)));

    setSaving(true);
    try {
      const message = await onSubmit(values);
      if (message) setError(message);
    } catch {
      setError(f.saveError);
    } finally {
      setSaving(false);
    }
  }

  const scheduled = values.frequency !== "as_needed";

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-3 text-sm" aria-describedby={error ? errorId : undefined}>
      <label className="block">
        <span className="mb-1 block font-medium">{f.name}</span>
        <input
          type="text"
          required
          maxLength={MEDICATION_TEXT_LIMITS.name}
          value={values.name}
          onChange={(e) => set("name", e.target.value)}
          className={FIELD}
        />
      </label>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block font-medium">{f.dose}</span>
          <input
            type="text"
            inputMode="decimal"
            required
            value={values.dose}
            onChange={(e) => set("dose", e.target.value)}
            className={FIELD}
          />
          <span className={HINT}>{f.doseHint}</span>
        </label>
        <label className="block">
          <span className="mb-1 block font-medium">{f.unit}</span>
          <select value={values.doseUnit} onChange={(e) => set("doseUnit", e.target.value)} className={FIELD}>
            {DOSE_UNITS.map((unit) => (
              <option key={unit} value={unit} className="text-black dark:bg-zinc-900 dark:text-zinc-100">{t.medications.doseUnits[unit]}</option>
            ))}
          </select>
        </label>
      </div>

      <label className="block">
        <span className="mb-1 block font-medium">{f.frequency}</span>
        <select value={values.frequency} onChange={(e) => set("frequency", e.target.value)} className={FIELD}>
          {FREQUENCY_OPTIONS.map((option) => (
            <option key={option.value} value={option.value} className="text-black dark:bg-zinc-900 dark:text-zinc-100">{t.medications.frequencies[option.value]}</option>
          ))}
        </select>
      </label>

      {values.frequency === "weekly" && (
        <fieldset className="space-y-1">
          <legend className="mb-1 font-medium">{f.days}</legend>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            {WEEKDAY_OPTIONS.map((day) => (
              <label key={day.value} className="flex items-center gap-1">
                <input
                  type="checkbox"
                  checked={values.weekDays.includes(day.value)}
                  onChange={() => toggleDay(day.value)}
                />
                {dayNames[day.value - 1]}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {scheduled && (
        <fieldset className="space-y-2">
          <legend className="mb-1 font-medium">{f.times}</legend>
          {values.times.map((time, index) => (
            <div key={index} className="flex items-center gap-2">
              <label className="flex-1">
                <span className="sr-only">{format(f.timeN, { n: index + 1 })}</span>
                <input type="time" required value={time} onChange={(e) => setTime(index, e.target.value)} className={FIELD} />
              </label>
              {values.times.length > 1 && (
                <button
                  type="button"
                  onClick={() => set("times", values.times.filter((_, i) => i !== index))}
                  aria-label={format(f.removeTimeN, { n: index + 1 })}
                  className="rounded border px-3 py-2 text-red-600 dark:text-red-400"
                >
                  {f.remove}
                </button>
              )}
            </div>
          ))}
          {values.times.length < MAX_TIMES_PER_DAY && (
            <button
              type="button"
              onClick={() => set("times", [...values.times, "12:00"])}
              className="text-blue-700 hover:underline dark:text-blue-400"
            >
              {f.addTime}
            </button>
          )}
        </fieldset>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block font-medium">{f.startDate}</span>
          <input type="date" required value={values.startDate} onChange={(e) => set("startDate", e.target.value)} className={FIELD} />
        </label>
        <label className="block">
          <span className="mb-1 block font-medium">{f.endDate}</span>
          <input type="date" value={values.endDate} onChange={(e) => set("endDate", e.target.value)} className={FIELD} />
        </label>
      </div>

      <label className="block">
        <span className="mb-1 block font-medium">{f.instructions}</span>
        <textarea
          rows={2}
          maxLength={MEDICATION_TEXT_LIMITS.instructions}
          value={values.instructions}
          onChange={(e) => set("instructions", e.target.value)}
          className={FIELD}
        />
        <span className={HINT}>{f.instructionsHint}</span>
      </label>

      {scheduled && (
        <fieldset className="space-y-2 rounded border p-3">
          <legend className="px-1 font-medium">{f.reminders}</legend>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={values.remindersEnabled}
              onChange={(e) => set("remindersEnabled", e.target.checked)}
            />
            {f.enableReminders}
          </label>
          <label className="block">
            <span className="mb-1 block">{f.reminderTime}</span>
            <select
              value={values.reminderMinutesBefore}
              disabled={!values.remindersEnabled}
              onChange={(e) => set("reminderMinutesBefore", Number(e.target.value))}
              className={`${FIELD} disabled:opacity-50`}
            >
              {REMINDER_OFFSET_OPTIONS.map((option) => (
                <option key={option.value} value={option.value} className="text-black dark:bg-zinc-900 dark:text-zinc-100">{t.medications.reminderOffsets[option.value]}</option>
              ))}
            </select>
          </label>
          <span className={HINT}>
            {f.remindersHelp}
          </span>
        </fieldset>
      )}

      {error && <p id={errorId} role="alert" className="text-red-600 dark:text-red-400">{error}</p>}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={saving}
          className="flex-1 rounded bg-blue-600 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {saving ? t.common.saving : submitLabel}
        </button>
        <button type="button" onClick={onCancel} className="flex-1 rounded border py-2">
          {t.common.cancel}
        </button>
      </div>
    </form>
  );
}
