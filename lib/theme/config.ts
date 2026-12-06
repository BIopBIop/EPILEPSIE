// Thèmes de l'interface (issue #104). Sans import : utilisé par le script anti-flash du
// layout, par le navigateur et par les tests.

export const THEMES = ["light", "dark"] as const;
export type Theme = (typeof THEMES)[number];

// Thème appliqué tant que l'utilisateur n'a rien choisi
export const DEFAULT_THEME: Theme = "light";

// Clé du localStorage qui mémorise le choix. Elle ne contient que "light" ou "dark" et
// n'est jamais envoyée au serveur.
export const THEME_STORAGE_KEY = "theme";

// Attribut posé sur <html> : la variante Tailwind dark: et les variables CSS le lisent
export const THEME_ATTRIBUTE = "data-theme";

export function isTheme(value: unknown): value is Theme {
  return typeof value === "string" && (THEMES as readonly string[]).includes(value);
}

// Valeur enregistrée (ou absente, ou invalide) -> thème à appliquer
export function resolveTheme(stored: string | null | undefined): Theme {
  return isTheme(stored) ? stored : DEFAULT_THEME;
}

// Script exécuté dans <head> avant le premier affichage : il pose data-theme sur <html>
// d'après le choix enregistré, ce qui évite le flash du thème clair en mode sombre. Il
// reprend resolveTheme en JavaScript autonome (aucun import possible à ce stade).
// localStorage peut être refusé (navigation privée, stockage bloqué) : thème par défaut.
export const THEME_INIT_SCRIPT = `(function(){var d=document.documentElement,t=${JSON.stringify(DEFAULT_THEME)};try{var s=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});if(${JSON.stringify(THEMES)}.indexOf(s)!==-1)t=s}catch(e){}d.setAttribute(${JSON.stringify(THEME_ATTRIBUTE)},t)})();`;
