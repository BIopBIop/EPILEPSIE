"use client";

import { useId, useState } from "react";
import { FormMessage } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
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
  const reminderHelpId = useId();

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
    <form onSubmit={handleSubmit} noValidate className="space-y-4" aria-describedby={error ? errorId : undefined}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={f.date}>
          <Input type="date" required value={values.date} onChange={(e) => set("date", e.target.value)} />
        </Field>
        <Field label={f.time}>
          <Input type="time" required value={values.time} onChange={(e) => set("time", e.target.value)} />
        </Field>
      </div>

      <Field label={f.type}>
        <Select value={values.type} onChange={(e) => set("type", e.target.value)}>
          {APPOINTMENT_TYPES.map((type) => (
            <option key={type} value={type}>{appointmentTypeLabel(type, t.appointments.types)}</option>
          ))}
        </Select>
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={f.professional}>
          <Input
            type="text"
            maxLength={APPOINTMENT_TEXT_LIMITS.professional}
            value={values.professional}
            onChange={(e) => set("professional", e.target.value)}
          />
        </Field>
        <Field label={f.address}>
          <Input
            type="text"
            maxLength={APPOINTMENT_TEXT_LIMITS.address}
            value={values.address}
            onChange={(e) => set("address", e.target.value)}
          />
        </Field>
      </div>

      <Field label={f.description}>
        <Textarea
          rows={2}
          maxLength={APPOINTMENT_TEXT_LIMITS.description}
          value={values.description}
          onChange={(e) => set("description", e.target.value)}
        />
      </Field>

      <Field label={f.notes}>
        <Textarea rows={3} maxLength={APPOINTMENT_TEXT_LIMITS.notes} value={values.notes} onChange={(e) => set("notes", e.target.value)} />
      </Field>

      <Field label={f.questions}>
        <Textarea
          rows={3}
          maxLength={APPOINTMENT_TEXT_LIMITS.questions}
          value={values.questions}
          onChange={(e) => set("questions", e.target.value)}
        />
      </Field>

      {showObservations && (
        <Field label={f.observations}>
          <Textarea
            rows={3}
            maxLength={APPOINTMENT_TEXT_LIMITS.observations}
            value={values.observations}
            onChange={(e) => set("observations", e.target.value)}
          />
        </Field>
      )}

      <Field label={f.reminder} hint={f.reminderHelp} hintId={reminderHelpId}>
        <Select value={values.reminder} onChange={(e) => set("reminder", e.target.value)} aria-describedby={reminderHelpId}>
          {REMINDER_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>{t.appointments.reminders[option.value]}</option>
          ))}
        </Select>
      </Field>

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
