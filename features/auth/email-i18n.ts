import { isLocale, localeFromCookieHeader, resolveLocale, type Locale } from "@/lib/i18n/config";
import { createI18n } from "@/lib/i18n/i18n";

// Langue d'un email d'authentification : celle enregistrée dans le compte, sinon celle de
// la requête qui le déclenche (cookie de langue, puis langue du navigateur), sinon français.
// `user` vient de Better Auth : le champ additionnel locale y figure sans être typé.
export function emailLocale(user: object, request?: Request): Locale {
  const saved = "locale" in user ? user.locale : undefined;
  if (isLocale(saved)) return saved;
  return resolveLocale(
    localeFromCookieHeader(request?.headers.get("cookie")),
    request?.headers.get("accept-language"),
  );
}

// Objet et texte d'un email d'authentification dans la langue donnée
export function localizedEmail(
  kind: "resetPassword" | "verifyEmail",
  locale: Locale,
  name: string,
  url: string,
): { subject: string; text: string } {
  const { t, format } = createI18n(locale);
  const email = t.emails[kind];
  return { subject: email.subject, text: format(email.text, { name, url }) };
}
