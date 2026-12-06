// Langues de l'application. Sans import : utilisé par le proxy, le serveur et le navigateur.
//
// Ajouter une langue : ajouter son code ici, ses réglages dans LOCALE_SETTINGS, puis son
// dictionnaire dans lib/i18n/messages/ (voir lib/i18n/README.md).

export const LOCALES = ["fr", "en"] as const;
export type Locale = (typeof LOCALES)[number];

// Langue par défaut, et langue de secours quand une traduction manque
export const DEFAULT_LOCALE: Locale = "fr";

// Cookie qui mémorise la langue choisie (un an). Il ne contient que le code de langue.
export const LOCALE_COOKIE = "langue";
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

type LocaleSettings = {
  // Nom de la langue dans cette langue, affiché dans le sélecteur
  nativeName: string;
  // Locale passée à Intl pour les dates, heures et nombres. Anglais : en-GB, pour garder
  // le jour avant le mois et l'horloge sur 24 h (pas d'ambiguïté sur une date de crise).
  intl: string;
};

export const LOCALE_SETTINGS: Record<Locale, LocaleSettings> = {
  fr: { nativeName: "Français", intl: "fr-FR" },
  en: { nativeName: "English", intl: "en-GB" },
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

// En-tête Accept-Language du navigateur -> langue prise en charge, ou null.
// "en-US,en;q=0.9,fr;q=0.8" -> "en" ; "de-DE" -> null.
export function matchAcceptLanguage(header: string | null | undefined): Locale | null {
  if (!header) return null;
  const ranked = header
    .split(",")
    .map((part, index) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      const weight = q ? Number(q.slice(2)) : 1;
      return { language: tag.trim().toLowerCase().split("-")[0], weight, index };
    })
    .filter((entry) => entry.language && Number.isFinite(entry.weight) && entry.weight > 0)
    // Poids décroissant, puis ordre d'apparition
    .sort((a, b) => b.weight - a.weight || a.index - b.index);
  return ranked.map((entry) => entry.language).find(isLocale) ?? null;
}

// Langue d'une requête : cookie choisi par l'utilisateur, sinon langue du navigateur,
// sinon français.
export function resolveLocale(cookieValue: string | null | undefined, acceptLanguage: string | null | undefined): Locale {
  if (isLocale(cookieValue)) return cookieValue;
  return matchAcceptLanguage(acceptLanguage) ?? DEFAULT_LOCALE;
}

// Valeur du cookie de langue dans un en-tête Cookie brut ("a=1; langue=en" -> "en")
export function localeFromCookieHeader(cookieHeader: string | null | undefined): Locale | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === LOCALE_COOKIE) {
      const value = rest.join("=");
      return isLocale(value) ? value : null;
    }
  }
  return null;
}
