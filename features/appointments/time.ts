import type { LocalNow } from "@/features/appointments/types";

// Fuseau de référence de l'application (France, Belgique, Suisse) : il sert à séparer
// les rendez-vous à venir des rendez-vous passés de façon identique sur le serveur et
// dans le navigateur, sans écart d'hydratation ni dépendance au fuseau du serveur.
export const APP_TIME_ZONE = "Europe/Paris";

// Date -> { date: "AAAA-MM-JJ", time: "HH:MM" } dans le fuseau de l'application
export function localNow(now = new Date(), timeZone = APP_TIME_ZONE): LocalNow {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "00";
  return { date: `${get("year")}-${get("month")}-${get("day")}`, time: `${get("hour")}:${get("minute")}` };
}

// Clé triable "AAAA-MM-JJ HH:MM" : l'ordre lexicographique est l'ordre chronologique
export function sortKey(item: { date: string; time: string }): string {
  return `${item.date} ${item.time}`;
}

// Un rendez-vous est « à venir » tant que son heure n'est pas passée
export function isUpcoming(item: { date: string; time: string }, now: LocalNow): boolean {
  return sortKey(item) >= sortKey(now);
}

// "2026-11-24" -> "24/11/2026" (sans passer par Date, donc sans décalage de fuseau).
// Format jour/mois/année commun au français et à l'anglais (en-GB) ; voir lib/i18n/dates.ts
// pour un format qui suit la langue.
export function formatDate(key: string): string {
  return key.split("-").reverse().join("/");
}
