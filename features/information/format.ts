import { formatDateKey } from "@/lib/i18n/dates";

// "2026-11-26" -> "26/11/2026" (fr-FR, en-GB), calculé en UTC : pas de décalage de fuseau
export function formatDate(key: string, intlLocale = "fr-FR"): string {
  return formatDateKey(key, intlLocale);
}
