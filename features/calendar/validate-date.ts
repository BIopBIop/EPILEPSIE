// Année minimale acceptée : évite 0000-01-01 et les dates absurdes.
// (Date.UTC traite aussi les années 0 à 99 comme 1900 à 1999, d'où ce garde-fou.)
const MIN_YEAR = 1900;

// Tolérance vers le futur, en jours. 1 jour couvre tous les fuseaux horaires :
// un utilisateur en UTC+14 peut déjà être « demain » alors que le serveur (UTC) est encore « aujourd'hui ».
const MAX_DAYS_IN_FUTURE = 1;

const DAY_MS = 86_400_000;

// "2026-02-30" -> false ; "2028-02-29" -> true ; "2027-02-29" -> false
export function isValidDateKey(key: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!match) return false;

  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  if (year < MIN_YEAR) return false;

  // Si le jour ou le mois déborde, Date « corrige » la valeur : on compare donc après coup.
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

// Lève une erreur si la date n'existe pas ou est trop lointaine dans le futur.
// Comparaison de chaînes AAAA-MM-JJ : l'ordre lexicographique est l'ordre chronologique.
export function assertValidSeizureDate(key: string, now = new Date()): void {
  if (!isValidDateKey(key)) throw new Error("Date invalide");

  const limit = new Date(now.getTime() + MAX_DAYS_IN_FUTURE * DAY_MS).toISOString().slice(0, 10);
  if (key > limit) throw new Error("Date trop éloignée dans le futur");
}