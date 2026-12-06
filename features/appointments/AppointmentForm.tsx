"use client";

import { useId, useState } from "react";
import { APPOINTMENT_TYPES, appointmentTypeLabel, REMINDER_OPTIONS } from "@/features/appointments/options";
import { APPOINTMENT_TEXT_LIMITS, appointmentInputSchema } from "@/features/appointments/schemas";
import type { AppointmentInput } from "@/features/appointments/schemas";
import { firstIssueMessage } from "@/lib/action-result";
import { useI18n } from "@/lib/i18n/I18nProvider";

type Props = {
  initial: AppointmentInput;
  /** Affiche le champ « Observations » (rendez-vous déjà passé ou en cours de modification). */
  showObservations: boolean;
  submitLabel: string;
  /** Renvoie un message d'erreur à afficher, ou null si l'enregistrement a réussi. */
  onSubmit: (input: AppointmentInput) => Promise<string | null>;
  onCancel: () => void;
};

const FIELD = "w-full rounded border bg-transparent p-2";

// Formulaire d'ajout ou de modification d'un rendez-vous, validé avec le même schéma
// que le serveur avant l'envoi.
export default function AppointmentForm({
  initial,
  showObservations,
  submitLabel,
  onSubmit,
  onCancel,
}: Props) {
  const { t, error: translateError } = useI18n();
  const f = t.appointments.form;
  const [values, setValues] = useState<AppointmentInput>(initial);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const errorId = useId();

  function set<K extends keyof AppointmentInput>(key: K, value: AppointmentInput[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (saving) return;
    setError("");

    const parsed = appointmentInputSchema.safeParse(values);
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

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-3 text-sm" aria-describedby={error ? errorId : undefined}>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block font-medium">{f.date}</span>
          <input type="date" required value={values.date} onChange={(e) => set("date", e.target.value)} className={FIELD} />
        </label>
        <label className="block">
          <span className="mb-1 block font-medium">{f.time}</span>
          <input type="time" required value={values.time} onChange={(e) => set("time", e.target.value)} className={FIELD} />
        </label>
      </div>

      <label className="block">
        <span className="mb-1 block font-medium">{f.type}</span>
        <select value={values.type} onChange={(e) => set("type", e.target.value)} className={FIELD}>
          {APPOINTMENT_TYPES.map((type) => (
            <option key={type} value={type} className="text-black dark:bg-zinc-900 dark:text-zinc-100">{appointmentTypeLabel(type, t.appointments.types)}</option>
          ))}
        </select>
      </label>

      <label className="block">
        <span className="mb-1 block font-medium">{f.professional}</span>
        <input
          type="text"
          maxLength={APPOINTMENT_TEXT_LIMITS.professional}
          value={values.professional}
          onChange={(e) => set("professional", e.target.value)}
          className={FIELD}
        />
      </label>

      <label className="block">
        <span className="mb-1 block font-medium">{f.address}</span>
        <input
          type="text"
          maxLength={APPOINTMENT_TEXT_LIMITS.address}
          value={values.address}
          onChange={(e) => set("address", e.target.value)}
          className={FIELD}
        />
      </label>

      <label className="block">
        <span className="mb-1 block font-medium">{f.description}</span>
        <textarea
          rows={2}
          maxLength={APPOINTMENT_TEXT_LIMITS.description}
          value={values.description}
          onChange={(e) => set("description", e.target.value)}
          className={FIELD}
        />
      </label>

      <label className="block">
        <span className="mb-1 block font-medium">{f.notes}</span>
        <textarea
          rows={3}
          maxLength={APPOINTMENT_TEXT_LIMITS.notes}
          value={values.notes}
          onChange={(e) => set("notes", e.target.value)}
          className={FIELD}
        />
      </label>

      <label className="block">
        <span className="mb-1 block font-medium">{f.questions}</span>
        <textarea
          rows={3}
          maxLength={APPOINTMENT_TEXT_LIMITS.questions}
          value={values.questions}
          onChange={(e) => set("questions", e.target.value)}
          className={FIELD}
        />
      </label>

      {showObservations && (
        <label className="block">
          <span className="mb-1 block font-medium">{f.observations}</span>
          <textarea
            rows={3}
            maxLength={APPOINTMENT_TEXT_LIMITS.observations}
            value={values.observations}
            onChange={(e) => set("observations", e.target.value)}
            className={FIELD}
          />
        </label>
      )}

      <label className="block">
        <span className="mb-1 block font-medium">{f.reminder}</span>
        <select value={values.reminder} onChange={(e) => set("reminder", e.target.value)} className={FIELD}>
          {REMINDER_OPTIONS.map((option) => (
            <option key={option.value} value={option.value} className="text-black dark:bg-zinc-900 dark:text-zinc-100">{t.appointments.reminders[option.value]}</option>
          ))}
        </select>
        <span className="mt-1 block text-xs text-zinc-600 dark:text-zinc-400">
          {f.reminderHelp}
        </span>
      </label>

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
