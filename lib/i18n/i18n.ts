import { DEFAULT_LOCALE, LOCALE_SETTINGS, type Locale } from "@/lib/i18n/config";
import { fr, type Messages } from "@/lib/i18n/messages/fr";
import { en } from "@/lib/i18n/messages/en";

// Cœur de l'internationalisation, sans dépendance serveur ou navigateur : utilisé par
// getI18n (Server Components), useI18n (Client Components) et les modules métier.

// Dictionnaire partiel d'une langue : chaque texte absent est pris dans le français
export type DeepPartial<T> = { [K in keyof T]?: T[K] extends string ? string : DeepPartial<T[K]> };

// Formes d'un texte qui dépend d'un nombre ("1 crise", "2 crises"). Catégories
// d'Intl.PluralRules : le français range 0 et 1 dans "one", l'anglais seulement 1.
export type PluralForms = { zero?: string; one: string; other: string };

export type TemplateParams = Record<string, string | number>;

const DICTIONARIES: Record<Locale, DeepPartial<Messages>> = { fr, en };

type Tree = { [key: string]: string | string[] | Tree };

// Copie de `base` où chaque texte présent dans `override` (et de même forme) le remplace.
// Une liste de textes (paragraphes) est remplacée en entier : la mélanger avec le français
// donnerait un texte moitié dans chaque langue.
function mergeWithFallback(base: Tree, override: Tree | undefined): Tree {
  if (!override) return base;
  const result: Tree = { ...base };
  for (const [key, value] of Object.entries(override)) {
    const fallback = base[key];
    if (Array.isArray(value) || Array.isArray(fallback)) {
      if (Array.isArray(value) && Array.isArray(fallback) && value.length > 0) result[key] = value;
    } else if (typeof value === "string" && (typeof fallback === "string" || fallback === undefined)) {
      result[key] = value;
    } else if (value && typeof value === "object" && (fallback === undefined || typeof fallback === "object")) {
      result[key] = mergeWithFallback((fallback as Tree | undefined) ?? {}, value);
    }
  }
  return result;
}

// Dictionnaire partiel complété par le français : chaque texte absent (ou de forme
// différente) est pris dans le dictionnaire de référence
export function withFrenchFallback(partial: DeepPartial<Messages>): Messages {
  return mergeWithFallback(fr as unknown as Tree, partial as Tree) as unknown as Messages;
}

const merged = new Map<Locale, Messages>();

// Dictionnaire complet d'une langue : les textes manquants viennent du français
export function getMessages(locale: Locale): Messages {
  let messages = merged.get(locale);
  if (!messages) {
    messages = locale === DEFAULT_LOCALE ? fr : withFrenchFallback(DICTIONARIES[locale]);
    merged.set(locale, messages);
  }
  return messages;
}

// "Bonjour {name}" + { name: "Léa" } -> "Bonjour Léa". Un paramètre inconnu reste tel quel.
export function interpolate(template: string, params?: TemplateParams): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in params ? String(params[key]) : match,
  );
}

export type I18n = {
  locale: Locale;
  // Locale Intl des dates et nombres ("fr-FR", "en-GB")
  intlLocale: string;
  t: Messages;
  // Texte avec paramètres : format(t.nav.hello, { name })
  format(template: string, params?: TemplateParams): string;
  // Texte qui dépend d'un nombre ; {count} reçoit le nombre formaté
  plural(forms: PluralForms, count: number, params?: TemplateParams): string;
  // Nombre formaté selon la langue (séparateur décimal, espaces)
  number(value: number, options?: Intl.NumberFormatOptions): string;
  // Liste ("a, b et c" / "a, b and c")
  list(items: readonly string[]): string;
  // Message d'erreur produit en français par un schéma ou une action -> langue choisie
  error(message: string): string;
};

// Message d'erreur à paramètres : "{field} : {max} caractères au maximum." reconnaît
// "Adresse : 200 caractères au maximum." avec field = "Adresse" et max = "200".
type ErrorPattern = { regex: RegExp; names: string[]; template: string };

function compileErrorPatterns(errors: Record<string, string>): ErrorPattern[] {
  return Object.entries(errors)
    .filter(([source]) => /\{\w+\}/.test(source))
    .map(([source, template]) => {
      const names: string[] = [];
      const pattern = source
        .split(/(\{\w+\})/)
        .map((part) => {
          const name = /^\{(\w+)\}$/.exec(part)?.[1];
          if (name) {
            names.push(name);
            return "(.+?)";
          }
          return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        })
        .join("");
      return { regex: new RegExp(`^${pattern}$`), names, template };
    });
}

const instances = new Map<Locale, I18n>();

export function createI18n(locale: Locale): I18n {
  const existing = instances.get(locale);
  if (existing) return existing;

  const t = getMessages(locale);
  const intlLocale = LOCALE_SETTINGS[locale].intl;
  const pluralRules = new Intl.PluralRules(intlLocale);
  const numberFormat = new Intl.NumberFormat(intlLocale);
  const listFormat = new Intl.ListFormat(intlLocale, { style: "long", type: "conjunction" });
  const errors: Record<string, string> = t.errors;
  const errorPatterns = compileErrorPatterns(errors);
  // Traduction exacte d'un message (ou d'un nom de champ), sinon le texte tel quel
  const exact = (message: string) => (Object.hasOwn(errors, message) ? errors[message] : message);

  const i18n: I18n = {
    locale,
    intlLocale,
    t,
    format: interpolate,
    plural(forms, count, params) {
      const category = pluralRules.select(count);
      const template =
        count === 0 && forms.zero !== undefined
          ? forms.zero
          : category === "one"
            ? forms.one
            : forms.other;
      return interpolate(template, { ...params, count: numberFormat.format(count) });
    },
    number(value, options) {
      return options ? new Intl.NumberFormat(intlLocale, options).format(value) : numberFormat.format(value);
    },
    list(items) {
      return listFormat.format(items);
    },
    error(message) {
      if (Object.hasOwn(errors, message)) return errors[message];
      for (const { regex, names, template } of errorPatterns) {
        const match = regex.exec(message);
        if (!match) continue;
        // Chaque paramètre (nom de champ…) est traduit à son tour s'il est connu
        const params = Object.fromEntries(names.map((name, i) => [name, exact(match[i + 1])]));
        return interpolate(template, params);
      }
      // Message sans traduction : affiché en français (langue de secours)
      return message;
    },
  };
  instances.set(locale, i18n);
  return i18n;
}
