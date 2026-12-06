// Dates affichées selon la langue, calculées par Intl : une nouvelle langue n'a aucun nom de
// mois ou de jour à traduire. Le stockage ne change pas (dates "AAAA-MM-JJ", instants UTC) :
// ces fonctions ne servent qu'à l'affichage.

const cache = new Map<string, Intl.DateTimeFormat>();

// Formateur réutilisé, en UTC : une date "AAAA-MM-JJ" ne glisse jamais d'un jour
function formatter(intlLocale: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = `${intlLocale}|${JSON.stringify(options)}`;
  let f = cache.get(key);
  if (!f) {
    f = new Intl.DateTimeFormat(intlLocale, { ...options, timeZone: "UTC" });
    cache.set(key, f);
  }
  return f;
}

function capitalize(text: string, intlLocale: string): string {
  return text.charAt(0).toLocaleUpperCase(intlLocale) + text.slice(1);
}

// Noms des 12 mois, avec majuscule : fr-FR -> ["Janvier", …], en-GB -> ["January", …]
export function monthNames(intlLocale: string): string[] {
  const f = formatter(intlLocale, { month: "long" });
  return Array.from({ length: 12 }, (_, i) => capitalize(f.format(Date.UTC(2026, i, 1)), intlLocale));
}

// Jours de la semaine abrégés, du lundi au dimanche, sans point final :
// fr-FR -> ["Lun", "Mar", …], en-GB -> ["Mon", "Tue", …]
export function weekdayNamesShort(intlLocale: string): string[] {
  const f = formatter(intlLocale, { weekday: "short" });
  // Le 1er janvier 2024 est un lundi
  return Array.from({ length: 7 }, (_, i) =>
    capitalize(f.format(Date.UTC(2024, 0, 1 + i)).replace(/\.$/, ""), intlLocale),
  );
}

// Initiales des jours, du lundi au dimanche (petits écrans) :
// fr-FR -> ["L", "M", "M", "J", "V", "S", "D"], en-GB -> ["M", "T", "W", …]
export function weekdayNamesNarrow(intlLocale: string): string[] {
  const f = formatter(intlLocale, { weekday: "narrow" });
  return Array.from({ length: 7 }, (_, i) => f.format(Date.UTC(2024, 0, 1 + i)).toLocaleUpperCase(intlLocale));
}

// Jours de la semaine complets, du lundi au dimanche, tels qu'Intl les écrit au milieu
// d'une phrase : fr-FR -> ["lundi", …], en-GB -> ["Monday", …]
export function weekdayNamesLong(intlLocale: string): string[] {
  const f = formatter(intlLocale, { weekday: "long" });
  return Array.from({ length: 7 }, (_, i) => f.format(Date.UTC(2024, 0, 1 + i)));
}

// "2026-11-24" -> "24/11/2026" (fr-FR, en-GB). Autres styles : { dateStyle: "long" }, etc.
export function formatDateKey(
  key: string,
  intlLocale: string,
  options: Intl.DateTimeFormatOptions = { day: "2-digit", month: "2-digit", year: "numeric" },
): string {
  const [year, month, day] = key.split("-").map(Number);
  return formatter(intlLocale, options).format(Date.UTC(year, month - 1, day));
}

// "2026-11" -> "nov. 2026" (court) ou "novembre 2026" (long)
export function formatMonthKey(key: string, intlLocale: string, month: "short" | "long" = "short"): string {
  const [year, m] = key.split("-").map(Number);
  return formatter(intlLocale, { month, year: "numeric" }).format(Date.UTC(year, m - 1, 1));
}
