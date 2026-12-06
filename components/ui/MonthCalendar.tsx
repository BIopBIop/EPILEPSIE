"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/components/ui/cn";
import { monthNames, weekdayNamesNarrow, weekdayNamesShort } from "@/lib/i18n/dates";

// Grille d'un mois (lundi en premier), sans logique métier : le calendrier des crises et
// celui des rendez-vous lui disent quoi afficher sur chaque jour (getDay). Les jours du
// mois précédent et suivant complètent les semaines, grisés et non cliquables.
//
// Rien ne passe par la couleur seule : chaque jour marqué a un nom accessible complet
// (label) et le composant parent affiche une légende et le détail du jour choisi.

export type DayMarker = {
  /** Couleur CSS du point (variable de thème : "var(--seizure-absence)") */
  color: string;
};

export type DayInfo = {
  /** Points sous le numéro (3 au plus sont dessinés) */
  markers?: DayMarker[];
  /** Contour du jour : "brand" (rendez-vous à venir) ou "muted" (rendez-vous passé) */
  outline?: "brand" | "muted";
  /** Nom accessible complet du jour (« 9 décembre, 1 crise notée ») */
  label?: string;
};

type MonthCalendarProps = {
  year: number;
  /** 0 = janvier */
  month: number;
  intlLocale: string;
  onMonthChange: (delta: number) => void;
  previousLabel: string;
  nextLabel: string;
  /** Jour choisi, "AAAA-MM-JJ" */
  selected: string | null;
  onSelect: (key: string) => void;
  getDay?: (key: string) => DayInfo;
  /** Aujourd'hui, "AAAA-MM-JJ" : numéro mis en valeur (aria-current="date") */
  today?: string;
  /** Élément à droite du titre (pastille « Exemple ») */
  badge?: ReactNode;
  /** Ligne sous le titre (« 3 crises ce mois-ci ») */
  summary?: ReactNode;
  className?: string;
};

const pad = (n: number) => String(n).padStart(2, "0");

export function dayKey(year: number, month: number, day: number): string {
  return `${year}-${pad(month + 1)}-${pad(day)}`;
}

export default function MonthCalendar({
  year,
  month,
  intlLocale,
  onMonthChange,
  previousLabel,
  nextLabel,
  selected,
  onSelect,
  getDay,
  today,
  badge,
  summary,
  className,
}: MonthCalendarProps) {
  const monthName = monthNames(intlLocale)[month];
  const shortDays = weekdayNamesShort(intlLocale);
  const narrowDays = weekdayNamesNarrow(intlLocale);

  const offset = (new Date(year, month, 1).getDay() + 6) % 7; // lundi = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevious = new Date(year, month, 0).getDate();
  const trailing = (7 - ((offset + daysInMonth) % 7)) % 7;

  return (
    <div className={className}>
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center justify-between gap-3 sm:justify-start">
          <Button variant="secondary" size="icon-sm" icon="chevronLeft" onClick={() => onMonthChange(-1)} aria-label={previousLabel} />
          <h2 className="text-lg font-semibold text-ink sm:text-xl">
            {monthName} {year}
          </h2>
          <Button variant="secondary" size="icon-sm" icon="chevronRight" onClick={() => onMonthChange(1)} aria-label={nextLabel} />
        </div>
        {badge && <div className="flex justify-center">{badge}</div>}
      </div>
      {summary && <p className="-mt-2 mb-3 text-center text-sm text-ink-muted sm:text-left">{summary}</p>}

      <div data-calendar-grid className="grid grid-cols-7 gap-1.5 text-center sm:gap-2">
        {shortDays.map((name, i) => (
          <div key={`jour-${i}`} className="pb-1 text-xs font-medium text-ink-muted">
            <abbr title={name} className="no-underline">
              <span className="sm:hidden">{narrowDays[i]}</span>
              <span className="max-sm:hidden">{name}</span>
            </abbr>
          </div>
        ))}

        {Array.from({ length: offset }, (_, i) => (
          <div key={`avant-${i}`} data-outside="before" aria-hidden="true" className="flex h-11 items-start justify-center pt-2 text-sm text-ink-subtle sm:h-14 sm:pt-3">
            {daysInPrevious - offset + i + 1}
          </div>
        ))}

        {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
          const key = dayKey(year, month, day);
          const info = getDay?.(key) ?? {};
          const isSelected = selected === key;
          const markers = info.markers ?? [];
          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelect(key)}
              aria-pressed={isSelected}
              aria-label={info.label}
              aria-current={today === key ? "date" : undefined}
              className={cn(
                "flex h-11 flex-col items-center justify-start gap-1 rounded-xl border pt-2 text-sm font-medium text-ink transition-colors sm:h-14 sm:pt-3",
                isSelected
                  ? "border-brand-line bg-brand-soft ring-1 ring-brand-line"
                  : info.outline === "brand"
                    ? "border-brand-line bg-surface ring-1 ring-brand-line hover:bg-brand-soft"
                    : info.outline === "muted"
                      ? "border-ink-subtle bg-surface ring-1 ring-ink-subtle hover:bg-surface-muted"
                      : "border-line bg-surface hover:border-brand-line hover:bg-brand-soft",
                today === key && "font-bold text-brand-text",
              )}
            >
              <span>{day}</span>
              {markers.length > 0 && (
                <span aria-hidden="true" className="flex gap-0.5">
                  {markers.slice(0, 3).map((marker, index) => (
                    <span key={index} className="h-1.5 w-1.5 rounded-full" style={{ background: marker.color }} />
                  ))}
                </span>
              )}
            </button>
          );
        })}

        {Array.from({ length: trailing }, (_, i) => (
          <div key={`apres-${i}`} data-outside="after" aria-hidden="true" className="flex h-11 items-start justify-center pt-2 text-sm text-ink-subtle sm:h-14 sm:pt-3">
            {i + 1}
          </div>
        ))}
      </div>
    </div>
  );
}
