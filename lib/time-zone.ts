// Conversions entre un instant (UTC) et une date + heure locales dans un fuseau IANA.
// Sans import : utilisé par le serveur, le navigateur et les scripts Node de prisma/scripts.

// Fuseau des données saisies avant l'enregistrement du fuseau (France, Belgique, Suisse)
export const DEFAULT_TIME_ZONE = "Europe/Paris";

// Longueur maximale d'un nom de fuseau, comme la colonne "Seizure"."timeZone" (VARCHAR(64))
export const MAX_TIME_ZONE_LENGTH = 64;

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;

const formatters = new Map<string, Intl.DateTimeFormat>();

// Un formateur par fuseau, réutilisé : la conversion de milliers de crises reste rapide
function formatter(timeZone: string): Intl.DateTimeFormat {
  let f = formatters.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    });
    formatters.set(timeZone, f);
  }
  return f;
}

type Fields = { year: number; month: number; day: number; hour: number; minute: number; second: number };

function localFields(instant: Date, timeZone: string): Fields {
  const parts = formatter(timeZone).formatToParts(instant);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return {
    year: get("year"),
    month: get("month"),
    day: get("day"),
    hour: get("hour"),
    minute: get("minute"),
    second: get("second"),
  };
}

// Décalage du fuseau à un instant donné, en millisecondes (Paris en hiver : +3 600 000)
function offsetAt(ms: number, timeZone: string): number {
  const f = localFields(new Date(ms), timeZone);
  const asUtc = Date.UTC(f.year, f.month - 1, f.day, f.hour, f.minute, f.second);
  return asUtc - (ms - (((ms % 1000) + 1000) % 1000));
}

// Vrai pour un nom de fuseau IANA reconnu par le moteur JavaScript ("Europe/Paris", "UTC")
export function isValidTimeZone(value: unknown): value is string {
  if (typeof value !== "string" || value === "" || value.length > MAX_TIME_ZONE_LENGTH) return false;
  try {
    formatter(value);
    return true;
  } catch {
    return false;
  }
}

// Fuseau du navigateur (ou du serveur), avec repli sur le fuseau par défaut
export function currentTimeZone(): string {
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return isValidTimeZone(zone) ? zone : DEFAULT_TIME_ZONE;
  } catch {
    return DEFAULT_TIME_ZONE;
  }
}

const pad = (n: number, size = 2) => String(n).padStart(size, "0");

// Instant -> { date: "AAAA-MM-JJ", time: "HH:MM" } dans le fuseau donné
export function localDateTime(instant: Date, timeZone: string): { date: string; time: string } {
  const f = localFields(instant, timeZone);
  return { date: `${pad(f.year, 4)}-${pad(f.month)}-${pad(f.day)}`, time: `${pad(f.hour)}:${pad(f.minute)}` };
}

// Date "AAAA-MM-JJ" + heure "HH:MM" locales dans un fuseau -> instant.
// Même règle que PostgreSQL (`timestamp AT TIME ZONE fuseau`), dont dépend la migration
// 20261209120000_structure_seizures :
//   - heure inexistante (passage à l'heure d'été, 02:30 le dernier dimanche de mars à Paris) :
//     décalage d'avant le changement, soit 02:30 +01:00 = 03:30 heure d'été ;
//   - heure ambiguë (passage à l'heure d'hiver, 02:30 le dernier dimanche d'octobre) :
//     décalage d'après le changement, soit la seconde occurrence (02:30 +01:00).
// Les entrées doivent avoir été validées (format et date existante).
export function zonedDateTimeToInstant(date: string, time: string, timeZone: string): Date {
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  const naive = Date.UTC(year, month - 1, day, hour, minute);

  // Décalages de part et d'autre : un seul changement d'heure au plus en 48 h
  const before = offsetAt(naive - DAY_MS, timeZone);
  const after = offsetAt(naive + DAY_MS, timeZone);
  if (before === after) return new Date(naive - before);

  const matches = (offset: number) => offsetAt(naive - offset, timeZone) === offset;
  const beforeOk = matches(before);
  const afterOk = matches(after);
  if (beforeOk && !afterOk) return new Date(naive - before);
  if (afterOk && !beforeOk) return new Date(naive - after);
  // Heure ambiguë (les deux conviennent) : décalage d'après le changement.
  // Heure inexistante (aucun ne convient) : décalage d'avant le changement.
  return new Date(naive - (beforeOk ? after : before));
}
