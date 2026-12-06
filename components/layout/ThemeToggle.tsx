"use client";

import { useI18n } from "@/lib/i18n/I18nProvider";
import { useTheme } from "@/lib/theme/useTheme";

type ThemeToggleProps = {
  // Libellé visible à côté de l'icône (gestion du compte) ; sinon icône seule (barre de navigation)
  showLabel?: boolean;
  className?: string;
};

// Bouton à bascule entre thème clair et thème sombre. Le libellé reste « Thème sombre » ;
// aria-pressed annonce s'il est actif. Le changement est immédiat, sans rechargement, et
// mémorisé par lib/theme (localStorage).
export default function ThemeToggle({ showLabel = false, className = "" }: ThemeToggleProps) {
  const { t } = useI18n();
  const { theme, setTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      aria-pressed={isDark}
      aria-label={showLabel ? undefined : t.theme.dark}
      title={showLabel ? undefined : t.theme.dark}
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className={`inline-flex items-center gap-2 rounded-lg border border-zinc-300 px-2 py-1.5 text-sm hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-zinc-600 dark:hover:bg-zinc-800 dark:focus-visible:outline-blue-400 ${className}`}
    >
      {/* Icône choisie par CSS (dark:) et non par l'état React : elle est juste dès le
          premier affichage, avant l'hydratation. Lune en clair, soleil en sombre. */}
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="h-4 w-4 fill-none stroke-current stroke-2 dark:hidden"
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
      </svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="hidden h-4 w-4 fill-none stroke-current stroke-2 dark:block"
      >
        <circle cx="12" cy="12" r="4" />
        <path
          strokeLinecap="round"
          d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
        />
      </svg>
      {showLabel && <span>{t.theme.dark}</span>}
    </button>
  );
}
