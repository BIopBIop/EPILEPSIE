"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { FormMessage } from "@/components/ui/Alert";
import Badge from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { cardClasses } from "@/components/ui/Card";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { Choice, Field, Fieldset, Input, Select, Textarea } from "@/components/ui/Field";
import MonthCalendar, { type DayInfo } from "@/components/ui/MonthCalendar";
import { cn } from "@/components/ui/cn";
import { appointmentTypeLabel } from "@/features/appointments/options";
import { SEIZURE_TYPE_COLORS } from "@/features/calendar/colors";
import { DEMO_START, fakeAppointments, fakeSeizures } from "@/features/calendar/demo-data";
import type { CalendarAppointment, Seizure } from "@/features/calendar/types";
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
import { useI18n } from "@/lib/i18n/I18nProvider";
import { formatDateKey, monthNames } from "@/lib/i18n/dates";

type Period = "month" | "3m" | "6m" | "all";

type Props = {
  mode?: "demo" | "personal";
  initialSeizures?: Seizure[];
  /** Rendez-vous de l'utilisateur, affichés en contour (mode personnel) */
  appointments?: CalendarAppointment[];
  initialYear?: number;
  initialMonth?: number;
  /** Jour choisi au premier affichage, "AAAA-MM-JJ" */
  initialSelected?: string | null;
  /** Aujourd'hui, "AAAA-MM-JJ", calculé par le serveur (rendu déterministe) */
  today?: string;
  userName?: string;
  className?: string;
};

export default function SeizureCalendar({
  mode = "demo",
  initialSeizures,
  appointments: appointmentsProp,
  initialYear,
  initialMonth,
  initialSelected,
  today,
  userName,
  className,
}: Props) {
  const isPersonal = mode === "personal";
  const i18n = useI18n();
  const { t, intlLocale, format, plural, list, error: translateError } = i18n;
  const c = t.calendar;
  const MONTHS = monthNames(intlLocale);
  const formatDate = (key: string) => formatDateKey(key, intlLocale);
  const fieldId = useId();
  const durationHintId = `${fieldId}-duree`;
  const triggersHintId = `${fieldId}-declencheurs`;

  const [seizures, setSeizures] = useState<Seizure[]>(
    isPersonal ? (initialSeizures ?? []) : fakeSeizures
  );
  const appointments = isPersonal ? (appointmentsProp ?? []) : fakeAppointments;
  // Démonstration : mois et jour fixes (DEMO_START) ; personnel : valeurs passées par la page
  const [year, setYear] = useState(initialYear ?? DEMO_START.year);
  const [month, setMonth] = useState(initialMonth ?? DEMO_START.month);
  const [selected, setSelected] = useState<string | null>(
    initialSelected !== undefined ? initialSelected : isPersonal ? null : DEMO_START.selected,
  );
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

  const seizuresOn = (key: string) =>
    seizures
      .filter((s) => s.date === key)
      .sort((a, b) => a.time.localeCompare(b.time));
  const appointmentsOn = (key: string) =>
    appointments.filter((a) => a.date === key).sort((a, b) => a.time.localeCompare(b.time));

  const monthPrefix = `${year}-${String(month + 1).padStart(2, "0")}`;
  const monthSeizures = seizures.filter((s) => s.date.startsWith(monthPrefix));
  const monthCount = monthSeizures.length;
  const monthHasAppointment = appointments.some((a) => a.date.startsWith(monthPrefix));
  // Légende : types présents dans le mois affiché, dans l'ordre de SEIZURE_TYPES
  const legendTypes = SEIZURE_TYPES.filter((code) => monthSeizures.some((s) => s.type === code));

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

  // Ce que la grille affiche sur un jour : un point par crise, un contour pour un rendez-vous
  function dayInfo(key: string): DayInfo {
    const daySeizures = seizuresOn(key);
    const dayAppointments = appointmentsOn(key);
    const details = [
      ...(daySeizures.length > 0 ? [plural(c.dayCount, daySeizures.length)] : []),
      ...(dayAppointments.length > 0 ? [plural(c.dayAppointments, dayAppointments.length)] : []),
    ];
    return {
      markers: daySeizures.map((s) => ({ color: SEIZURE_TYPE_COLORS[s.type] })),
      outline:
        dayAppointments.length === 0 ? undefined : !today || key >= today ? "brand" : "muted",
      label:
        details.length > 0
          ? format(c.dayLabel, {
              date: formatDateKey(key, intlLocale, { day: "numeric", month: "long" }),
              details: list(details),
            })
          : undefined,
    };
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
  const selectedAppointments = selected ? appointmentsOn(selected) : [];
  // "mercredi 9 décembre" -> "Mercredi 9 décembre"
  const selectedTitle = selected
    ? (() => {
        const text = formatDateKey(selected, intlLocale, { weekday: "long", day: "numeric", month: "long" });
        return text.charAt(0).toLocaleUpperCase(intlLocale) + text.slice(1);
      })()
    : "";

  return (
    <div className={cn(cardClasses({ raised: !isPersonal }), "w-full text-left", className)}>
      <MonthCalendar
        year={year}
        month={month}
        intlLocale={intlLocale}
        onMonthChange={changeMonth}
        previousLabel={c.previousMonth}
        nextLabel={c.nextMonth}
        selected={selected}
        onSelect={selectDay}
        getDay={dayInfo}
        today={today}
        badge={!isPersonal && <Badge tone="warning">{c.demoBadge}</Badge>}
        summary={plural(c.monthCount, monthCount)}
      />

      {selected && (
        <div className="mt-5 space-y-3 rounded-2xl bg-surface-muted p-4">
          <h3 className="text-sm font-semibold text-ink">{selectedTitle}</h3>

          {selectedAppointments.length > 0 && (
            <ul className="space-y-1 text-sm">
              {selectedAppointments.map((a) => (
                <li key={`${a.date}-${a.time}-${a.type}`} className="flex items-center gap-2 text-ink-muted">
                  <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-[3px] border-2 border-brand-line" />
                  {format(c.appointmentAt, { type: appointmentTypeLabel(a.type, t.appointments.types), time: a.time })}
                </li>
              ))}
              {isPersonal && (
                <li>
                  <Link href="/rendez-vous" className="text-sm font-medium text-brand-text underline-offset-4 hover:underline">
                    {c.seeAppointments}
                  </Link>
                </li>
              )}
            </ul>
          )}

          {selectedSeizures.length === 0 && <p className="text-sm text-ink-muted">{c.noSeizureThatDay}</p>}

          {selectedSeizures.length > 0 && (
            <ul className="space-y-2">
              {selectedSeizures.map((s, i) => (
                <li
                  key={s.id ?? i}
                  className="flex items-start justify-between gap-3 rounded-xl border border-line bg-surface p-3 text-sm"
                >
                  <div className="flex min-w-0 flex-1 gap-2.5">
                    <span
                      aria-hidden="true"
                      className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                      style={{ background: SEIZURE_TYPE_COLORS[s.type] }}
                    />
                    <div className="min-w-0">
                      <p className="font-semibold text-ink">
                        {format(c.typeAt, { type: seizureTypeLabel(s.type, t.seizure), time: s.time })}
                      </p>
                      <p className="text-ink-muted">
                        {format(c.details, {
                          duration: durationLabel(s.durationSeconds, c.durationNotSpecified),
                          triggers: formatTriggers(s.triggers, t.seizure),
                        })}
                      </p>
                      {s.notes && (
                        <p className="whitespace-pre-line text-ink-muted">{format(c.notesValue, { notes: s.notes })}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <Button variant="ghost" size="icon-sm" icon="pencil" onClick={() => startEdit(s)} aria-label={c.editThis} title={c.editThis} />
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      icon="trash"
                      onClick={() => handleDelete(s)}
                      aria-label={c.deleteThis}
                      title={c.deleteThis}
                      className="text-danger-text hover:text-danger-text"
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}

          {error && <FormMessage tone="error">{error}</FormMessage>}

          {!showForm ? (
            <Button block onClick={openAddForm}>
              {c.addSeizure}
            </Button>
          ) : (
            <div className="space-y-4 rounded-xl border border-line bg-surface p-4">
              <p className="font-display font-semibold text-ink">{editing ? c.editTitle : c.newTitle}</p>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={c.time}>
                  <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
                </Field>

                <Field label={c.type}>
                  <Select value={type} onChange={(e) => setType(e.target.value as SeizureTypeCode)}>
                    {SEIZURE_TYPES.map((code) => (
                      <option key={code} value={code}>{t.seizure.types[code]}</option>
                    ))}
                  </Select>
                </Field>
              </div>

              <Fieldset legend={c.durationLegend} hint={c.durationHint} hintId={durationHintId}>
                <div className="flex gap-3">
                  <Field label={c.minutes} className="flex-1">
                    <Input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      autoComplete="off"
                      maxLength={MINUTES_MAX_DIGITS}
                      aria-describedby={durationHintId}
                      value={durationMinutes}
                      onChange={(e) => setDurationMinutes(keepDigits(e.target.value, MINUTES_MAX_DIGITS))}
                    />
                  </Field>
                  <Field label={c.seconds} className="flex-1">
                    <Input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      autoComplete="off"
                      maxLength={SECONDS_MAX_DIGITS}
                      aria-describedby={durationHintId}
                      value={durationSecs}
                      onChange={(e) => setDurationSecs(keepDigits(e.target.value, SECONDS_MAX_DIGITS))}
                    />
                  </Field>
                </div>
              </Fieldset>

              <Fieldset legend={c.triggersLegend} hint={c.triggersHint} hintId={triggersHintId}>
                <div className="grid grid-cols-2 gap-2">
                  {SEIZURE_TRIGGERS.map((code) => (
                    <Choice
                      key={code}
                      label={t.seizure.triggers[code]}
                      checked={triggers.includes(code)}
                      onChange={(e) => toggleTrigger(code, e.target.checked)}
                      aria-describedby={triggersHintId}
                    />
                  ))}
                </div>
              </Fieldset>

              <Field label={c.notes}>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  maxLength={MAX_NOTES_LENGTH}
                  rows={3}
                />
              </Field>

              <div className="flex gap-2">
                <Button onClick={handleSave} disabled={saving} className="flex-1">
                  {saving ? t.common.saving : t.common.save}
                </Button>
                <Button variant="secondary" onClick={closeForm} className="flex-1">
                  {t.common.cancel}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {(legendTypes.length > 0 || monthHasAppointment) && (
        <ul aria-label={c.legendLabel} className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-ink-muted">
          {legendTypes.map((code) => (
            <li key={code} className="flex items-center gap-1.5">
              <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: SEIZURE_TYPE_COLORS[code] }} />
              {t.seizure.types[code]}
            </li>
          ))}
          {monthHasAppointment && (
            <li className="flex items-center gap-1.5">
              <span aria-hidden="true" className="h-2.5 w-2.5 rounded-[3px] border-2 border-brand-line" />
              {c.legendAppointment}
            </li>
          )}
        </ul>
      )}

      {isPersonal && (
        <div className="mt-5 space-y-2 border-t border-line pt-5 text-sm">
          <p className="font-display font-semibold text-ink">{c.exportTitle}</p>
          <div className="flex flex-wrap gap-2">
            <Select
              value={period}
              onChange={(e) => setPeriod(e.target.value as Period)}
              aria-label={c.exportPeriod}
              className="w-auto flex-1"
            >
              <option value="month">{c.periodMonth}</option>
              <option value="3m">{c.period3m}</option>
              <option value="6m">{c.period6m}</option>
              <option value="all">{c.exportAll}</option>
            </Select>
            <Button variant="secondary" icon="download" onClick={handleExport} disabled={exporting}>
              {exporting ? c.exporting : c.exportButton}
            </Button>
          </div>
          {exportError && <FormMessage tone="error">{exportError}</FormMessage>}
        </div>
      )}

      <ConfirmDialog
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        title={c.deleteTitle}
        closeLabel={c.deleteCancel}
        pending={deleting}
      >
        {toDelete &&
          format(c.deleteText, {
            type: seizureTypeLabel(toDelete.type, t.seizure),
            date: formatDate(toDelete.date),
            time: toDelete.time,
          })}
      </ConfirmDialog>

      <p className="mt-4 text-xs text-ink-subtle">
        {isPersonal ? c.personalFooter : c.demoFooter}
      </p>
    </div>
  );
}
