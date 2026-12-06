"use client";

import { useId, useState, useTransition } from "react";
import { changeLanguage } from "@/features/account/actions";
import { LOCALES, LOCALE_SETTINGS } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/I18nProvider";

type LanguageSwitcherProps = { className?: string };

// Sélecteur de langue du pied de page et de la gestion du compte. Le choix est enregistré
// par changeLanguage (cookie, et compte si connecté), puis la page est rechargée : chaque
// page est rendue côté serveur dans la nouvelle langue.
export default function LanguageSwitcher({ className = "" }: LanguageSwitcherProps) {
  const { t, locale, error } = useI18n();
  const selectId = useId();
  const [pending, startTransition] = useTransition();
  const [failure, setFailure] = useState<string | null>(null);

  function handleChange(next: string) {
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

  return (
    <div className={`flex flex-wrap items-center gap-2 text-sm ${className}`}>
      <label htmlFor={selectId}>{t.language.label}</label>
      <select
        id={selectId}
        value={locale}
        disabled={pending}
        onChange={(event) => handleChange(event.target.value)}
        className="rounded border px-2 py-1 dark:bg-zinc-900"
      >
        {LOCALES.map((code) => (
          // lang : chaque nom de langue est lu avec la bonne prononciation
          <option key={code} value={code} lang={code}>
            {LOCALE_SETTINGS[code].nativeName}
          </option>
        ))}
      </select>
      {pending && <span role="status">{t.language.changing}</span>}
      {failure && <span role="alert" className="text-red-700 dark:text-red-400">{failure}</span>}
    </div>
  );
}
