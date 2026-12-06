// Lecture et changement du thème dans le navigateur. Point unique : aucun composant ne
// touche lui-même à data-theme ni au localStorage.

import { THEME_ATTRIBUTE, THEME_STORAGE_KEY, resolveTheme, type Theme } from "@/lib/theme/config";

// Événement émis à chaque changement dans cet onglet (les autres onglets reçoivent "storage")
export const THEME_CHANGE_EVENT = "theme-change";

// Thème affiché actuellement, lu sur <html> (posé par le script anti-flash ou setTheme)
export function getDocumentTheme(): Theme {
  return resolveTheme(document.documentElement.getAttribute(THEME_ATTRIBUTE));
}

// Applique un thème sur <html>, sans l'enregistrer
export function applyTheme(theme: Theme): void {
  document.documentElement.setAttribute(THEME_ATTRIBUTE, theme);
}

// Thème enregistré, ou thème par défaut si rien n'est enregistré ou si le stockage est refusé
export function readStoredTheme(): Theme {
  try {
    return resolveTheme(window.localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return resolveTheme(null);
  }
}

// Change le thème immédiatement (sans rechargement) et mémorise le choix
export function setTheme(theme: Theme): void {
  applyTheme(theme);
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Stockage refusé : le thème s'applique quand même pour cette page
  }
  window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
}

// Abonnement aux changements de thème : dans cet onglet, et depuis un autre onglet
// (événement storage, que le navigateur n'émet que dans les autres onglets).
export function subscribeTheme(onChange: () => void): () => void {
  function handleStorage(event: StorageEvent) {
    if (event.key !== THEME_STORAGE_KEY && event.key !== null) return;
    applyTheme(readStoredTheme());
    onChange();
  }
  window.addEventListener(THEME_CHANGE_EVENT, onChange);
  window.addEventListener("storage", handleStorage);
  return () => {
    window.removeEventListener(THEME_CHANGE_EVENT, onChange);
    window.removeEventListener("storage", handleStorage);
  };
}
