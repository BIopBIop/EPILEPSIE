// Durée des crises. Sans import : utilisé par le formulaire, le schéma Zod, les statistiques
// et le script de vérification de la migration (exécuté par Node seul).
//
// La durée est saisie en minutes et secondes (chiffres uniquement) et stockée en secondes
// dans durationSeconds. Le texte affiché est calculé par durationLabel, jamais stocké.

// Texte affiché quand la durée n'est pas renseignée
export const DEFAULT_DURATION = "Non précisée";

// Au-delà de 24 h, la durée est refusée
export const MAX_DURATION_SECONDS = 86_400;
export const MAX_DURATION_MINUTES = MAX_DURATION_SECONDS / 60;

// Longueur maximale des champs du formulaire : 4 chiffres pour les minutes, 2 pour les secondes
export const MINUTES_MAX_DIGITS = 4;
export const SECONDS_MAX_DIGITS = 2;

const DIGITS = /^\d*$/;

// 90 -> "1 min 30 s" ; 120 -> "2 min" ; 45 -> "45 s"
export function formatSeconds(total: number): string {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return m > 0 ? (s > 0 ? `${m} min ${s} s` : `${m} min`) : `${s} s`;
}

// Ne garde que les chiffres d'une saisie, dans la limite de longueur du champ
export function keepDigits(value: string, maxDigits: number): string {
  return value.replace(/\D/g, "").slice(0, maxDigits);
}

export type DurationFieldsResult =
  | { ok: true; seconds: number | null }
  | { ok: false; message: string };

// Champs « Minutes » et « Secondes » du formulaire -> durée totale en secondes.
// Deux champs vides : durée non précisée (null). Un champ vide compte pour 0.
export function durationFromFields(minutes: string, seconds: string): DurationFieldsResult {
  const m = minutes.trim();
  const s = seconds.trim();
  if (m === "" && s === "") return { ok: true, seconds: null };
  if (!DIGITS.test(m) || !DIGITS.test(s)) {
    return { ok: false, message: "Durée : chiffres uniquement" };
  }
  const minutesValue = m === "" ? 0 : Number(m);
  const secondsValue = s === "" ? 0 : Number(s);
  if (secondsValue > 59) return { ok: false, message: "Durée : les secondes vont de 0 à 59" };
  const total = minutesValue * 60 + secondsValue;
  if (total < 1) return { ok: false, message: "Durée : au moins 1 seconde" };
  if (total > MAX_DURATION_SECONDS) {
    return { ok: false, message: "Durée trop longue (24 h maximum)" };
  }
  return { ok: true, seconds: total };
}

// Durée en secondes -> valeurs des champs du formulaire (pré-remplissage d'une modification)
export function durationToFields(total: number | null): { minutes: string; seconds: string } {
  if (total === null) return { minutes: "", seconds: "" };
  const m = Math.floor(total / 60);
  const s = total % 60;
  return { minutes: m > 0 ? String(m) : "", seconds: s > 0 ? String(s) : "" };
}

// Texte affiché d'une durée : 90 -> "1 min 30 s" ; null -> "Non précisée".
// « min » et « s » sont des symboles d'unité communs aux langues prises en charge ;
// seul le texte d'une durée absente se traduit (notSpecified, voir t.calendar.durationNotSpecified).
export function durationLabel(seconds: number | null, notSpecified: string = DEFAULT_DURATION): string {
  return seconds === null ? notSpecified : formatSeconds(seconds);
}

// Lecture des anciennes durées saisies en texte libre, avant le passage aux champs numériques.
// Sert uniquement à vérifier la migration 20261207120000_add_seizure_duration_seconds, qui
// reproduit cette règle en SQL (pnpm run prisma:verifier-crises compare les deux) :
// toute modification ici doit rester cohérente avec elle (voir prisma/README.md).
// "1 min 30 s" -> 90 ; "30 s" -> 30 ; "2 min" -> 120 ; "1,5 min" -> 90 ; "Non précisée" -> null
export function parseDurationSeconds(text: string): number | null {
  const t = text.toLowerCase().replace(",", ".");
  const min = t.match(/(\d+(?:\.\d+)?)\s*min/);
  const sec = t.match(/(\d+(?:\.\d+)?)\s*s(?:ec|econdes?)?\b/);
  if (!min && !sec) return null;
  const total = Math.round((min ? parseFloat(min[1]) * 60 : 0) + (sec ? parseFloat(sec[1]) : 0));
  return total <= MAX_DURATION_SECONDS ? total : null;
}
