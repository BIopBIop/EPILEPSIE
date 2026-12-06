"use client";

import { useCallback, useId, useRef, useState, useTransition } from "react";
import { Select } from "@/components/ui/Field";
import { cn } from "@/components/ui/cn";
import { useDismiss } from "@/components/ui/useDismiss";
import { changeLanguage } from "@/features/account/actions";
import { LOCALES, LOCALE_SETTINGS, type Locale } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/I18nProvider";

type LanguageSwitcherProps = {
  /**
   * - select (par défaut) : liste déroulante avec son libellé (gestion du compte, menu mobile)
   * - compact : bouton « FR » de la barre de navigation, qui ouvre la liste des langues
   */
  variant?: "select" | "compact";
  className?: string;
};

// Enregistre la langue choisie (cookie, et compte si connecté) par changeLanguage, puis
// recharge la page : chaque page est rendue côté serveur dans la nouvelle langue.
function useLanguageChange() {
  const { error } = useI18n();
  const [pending, startTransition] = useTransition();
  const [failure, setFailure] = useState<string | null>(null);

  function change(next: string) {
    setFailure(null);
    startTransition(async () => {
      const result = await changeLanguage(next);
      if (!result.ok) {
        setFailure(error(result.error));
        return;
      }
      // Rechargement complet : la langue fait partie du layout racine
      window.location.reload();
    });
  }

  return { change, pending, failure };
}

export default function LanguageSwitcher({ variant = "select", className }: LanguageSwitcherProps) {
  return variant === "compact" ? <CompactSwitcher className={className} /> : <SelectSwitcher className={className} />;
}

function SelectSwitcher({ className }: { className?: string }) {
  const { t, locale } = useI18n();
  const selectId = useId();
  const { change, pending, failure } = useLanguageChange();

  return (
    <div className={cn("flex flex-wrap items-center gap-3 text-sm", className)}>
      <label htmlFor={selectId} className="font-medium text-ink">
        {t.language.label}
      </label>
      <Select
        id={selectId}
        value={locale}
        disabled={pending}
        onChange={(event) => change(event.target.value)}
        className="w-auto"
      >
        {LOCALES.map((code) => (
          // lang : chaque nom de langue est lu avec la bonne prononciation
          <option key={code} value={code} lang={code}>
            {LOCALE_SETTINGS[code].nativeName}
          </option>
        ))}
      </Select>
      {pending && <span role="status" className="text-ink-muted">{t.language.changing}</span>}
      {failure && <span role="alert" className="text-danger-text">{failure}</span>}
    </div>
  );
}

function CompactSwitcher({ className }: { className?: string }) {
  const { t, locale, format } = useI18n();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listId = useId();
  const { change, pending, failure } = useLanguageChange();
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, close, containerRef, buttonRef);

  function choose(code: Locale) {
    setOpen(false);
    if (code !== locale) change(code);
  }

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls={listId}
        aria-label={format(t.language.current, { language: LOCALE_SETTINGS[locale].nativeName })}
        disabled={pending}
        className="inline-flex h-11 min-w-11 items-center justify-center rounded-xl border border-line bg-surface px-3 text-sm font-semibold text-ink hover:bg-surface-muted disabled:opacity-50"
      >
        <span aria-hidden="true">{locale.toUpperCase()}</span>
      </button>

      <ul
        id={listId}
        hidden={!open}
        className="absolute right-0 top-full z-50 mt-2 w-44 rounded-xl border border-line bg-surface p-1.5 shadow-raised"
      >
        {LOCALES.map((code) => (
          <li key={code}>
            <button
              type="button"
              lang={code}
              aria-current={code === locale ? "true" : undefined}
              onClick={() => choose(code)}
              className={cn(
                "flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-surface-muted",
                code === locale ? "font-semibold text-brand-text" : "text-ink",
              )}
            >
              {LOCALE_SETTINGS[code].nativeName}
              <span aria-hidden="true" className="text-xs text-ink-subtle">
                {code.toUpperCase()}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {pending && <span role="status" className="sr-only">{t.language.changing}</span>}
      {failure && (
        <p role="alert" className="absolute right-0 top-full mt-2 w-56 rounded-xl border border-danger-line bg-danger-soft p-3 text-sm text-danger-text">
          {failure}
        </p>
      )}
    </div>
  );
}
