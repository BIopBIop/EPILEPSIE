"use client";

import { useSyncExternalStore } from "react";
import { DEFAULT_THEME, type Theme } from "@/lib/theme/config";
import { getDocumentTheme, setTheme, subscribeTheme } from "@/lib/theme/theme";

// Thème courant pour un Client Component. Côté serveur (et pendant l'hydratation), le
// thème réel est inconnu : DEFAULT_THEME, puis la valeur de <html> dès l'hydratation.
// Tous les sélecteurs de la page partagent la même source et restent synchronisés.
export function useTheme(): { theme: Theme; setTheme: (theme: Theme) => void } {
  const theme = useSyncExternalStore(subscribeTheme, getDocumentTheme, () => DEFAULT_THEME);
  return { theme, setTheme };
}
