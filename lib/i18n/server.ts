import { cookies, headers } from "next/headers";
import { locale as rootLocale } from "next/root-params";
import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE, resolveLocale, type Locale } from "@/lib/i18n/config";
import { createI18n, type I18n } from "@/lib/i18n/i18n";

// Langue de la page en cours de rendu (Server Components, generateMetadata).
// Elle vient du segment caché app/[locale], choisi par le proxy d'après le cookie de langue
// ou la langue du navigateur : les adresses visibles restent sans préfixe (/calendrier).
export async function getLocale(): Promise<Locale> {
  const value = await rootLocale();
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

export async function getI18n(): Promise<I18n> {
  return createI18n(await getLocale());
}

// Langue d'une Server Action ou d'une route API, où next/root-params n'est pas disponible :
// même règle que le proxy (cookie, puis Accept-Language, puis français).
export async function getRequestLocale(): Promise<Locale> {
  const [cookieStore, requestHeaders] = await Promise.all([cookies(), headers()]);
  return resolveLocale(cookieStore.get(LOCALE_COOKIE)?.value, requestHeaders.get("accept-language"));
}
