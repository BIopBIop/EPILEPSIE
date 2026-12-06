"use client";

import { useId, useState } from "react";
import { FormMessage } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { controlClasses, hintClasses, labelClasses } from "@/components/ui/Field";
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

// Les aides restent dans le <label> : elles font partie du nom du champ (« Dose par prise »)
const FIELD = controlClasses;
const HINT = hintClasses;
const CHECK = "h-4 w-4 shrink-0 accent-brand";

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
    <form onSubmit={handleSubmit} noValidate className="space-y-4 text-sm text-ink" aria-describedby={error ? errorId : undefined}>
      <label className="block">
        <span className={labelClasses}>{f.name}</span>
        <input
          type="text"
          required
          maxLength={MEDICATION_TEXT_LIMITS.name}
          value={values.name}
          onChange={(e) => set("name", e.target.value)}
          className={FIELD}
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className={labelClasses}>{f.dose}</span>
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
          <span className={labelClasses}>{f.unit}</span>
          <select value={values.doseUnit} onChange={(e) => set("doseUnit", e.target.value)} className={FIELD}>
            {DOSE_UNITS.map((unit) => (
              <option key={unit} value={unit}>{t.medications.doseUnits[unit]}</option>
            ))}
          </select>
        </label>
      </div>

      <label className="block">
        <span className={labelClasses}>{f.frequency}</span>
        <select value={values.frequency} onChange={(e) => set("frequency", e.target.value)} className={FIELD}>
          {FREQUENCY_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>{t.medications.frequencies[option.value]}</option>
          ))}
        </select>
      </label>

      {values.frequency === "weekly" && (
        <fieldset className="space-y-1">
          <legend className="mb-1.5 text-sm font-medium text-ink">{f.days}</legend>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            {WEEKDAY_OPTIONS.map((day) => (
              <label key={day.value} className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  className={CHECK}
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
          <legend className="mb-1.5 text-sm font-medium text-ink">{f.times}</legend>
          {values.times.map((time, index) => (
            <div key={index} className="flex items-center gap-2">
              <label className="flex-1">
                <span className="sr-only">{format(f.timeN, { n: index + 1 })}</span>
                <input type="time" required value={time} onChange={(e) => setTime(index, e.target.value)} className={FIELD} />
              </label>
              {values.times.length > 1 && (
                <Button
                  variant="danger-outline"
                  onClick={() => set("times", values.times.filter((_, i) => i !== index))}
                  aria-label={format(f.removeTimeN, { n: index + 1 })}
                >
                  {f.remove}
                </Button>
              )}
            </div>
          ))}
          {values.times.length < MAX_TIMES_PER_DAY && (
            <Button variant="link" onClick={() => set("times", [...values.times, "12:00"])}>
              {f.addTime}
            </Button>
          )}
        </fieldset>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className={labelClasses}>{f.startDate}</span>
          <input type="date" required value={values.startDate} onChange={(e) => set("startDate", e.target.value)} className={FIELD} />
        </label>
        <label className="block">
          <span className={labelClasses}>{f.endDate}</span>
          <input type="date" value={values.endDate} onChange={(e) => set("endDate", e.target.value)} className={FIELD} />
        </label>
      </div>

      <label className="block">
        <span className={labelClasses}>{f.instructions}</span>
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
        <fieldset className="space-y-3 rounded-xl border border-line p-4">
          <legend className="px-1 text-sm font-medium text-ink">{f.reminders}</legend>
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              className={CHECK}
              checked={values.remindersEnabled}
              onChange={(e) => set("remindersEnabled", e.target.checked)}
            />
            {f.enableReminders}
          </label>
          <label className="block">
            <span className={labelClasses}>{f.reminderTime}</span>
            <select
              value={values.reminderMinutesBefore}
              disabled={!values.remindersEnabled}
              onChange={(e) => set("reminderMinutesBefore", Number(e.target.value))}
              className={FIELD}
            >
              {REMINDER_OFFSET_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{t.medications.reminderOffsets[option.value]}</option>
              ))}
            </select>
          </label>
          <span className={HINT}>
            {f.remindersHelp}
          </span>
        </fieldset>
      )}

      {error && <FormMessage tone="error" id={errorId}>{error}</FormMessage>}

      <div className="flex gap-2">
        <Button type="submit" disabled={saving} className="flex-1">
          {saving ? t.common.saving : submitLabel}
        </Button>
        <Button variant="secondary" onClick={onCancel} className="flex-1">
          {t.common.cancel}
        </Button>
      </div>
    </form>
  );
}
