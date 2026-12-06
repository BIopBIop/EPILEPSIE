"use client";

import Icon from "@/components/ui/Icon";
import { buttonClasses } from "@/components/ui/Button";
import { cn } from "@/components/ui/cn";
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
      className={cn(
        showLabel
          ? buttonClasses({ variant: "secondary", size: "md" })
          : "inline-flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface text-lg text-ink hover:bg-surface-muted",
        className,
      )}
    >
      {/* Icône choisie par CSS (dark:) et non par l'état React : elle est juste dès le
          premier affichage, avant l'hydratation. Lune en clair, soleil en sombre. */}
      <span className="dark:hidden">
        <Icon name="moon" />
      </span>
      <span className="hidden dark:inline">
        <Icon name="sun" />
      </span>
      {showLabel && <span>{t.theme.dark}</span>}
    </button>
  );
}
