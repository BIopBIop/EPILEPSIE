// Constantes des statistiques globales. Aucune dépendance serveur : importable partout.

/**
 * Seuil minimal d'utilisateurs distincts pour afficher une valeur. En dessous, la valeur
 * est masquée : un petit effectif permettrait de deviner les données d'une personne.
 */
export const MIN_USERS = 10;

// Nombre de jours de conservation des instantanés quotidiens (seul le dernier est affiché)
export const SNAPSHOT_RETENTION_DAYS = 30;

// Année de naissance acceptée : bornes larges, vérifiées côté serveur
export const MIN_BIRTH_YEAR = 1900;

export const AGE_BRACKETS = [
  { code: "UNDER_12", label: "Moins de 12 ans", min: 0, max: 11 },
  { code: "12_17", label: "12 à 17 ans", min: 12, max: 17 },
  { code: "18_25", label: "18 à 25 ans", min: 18, max: 25 },
  { code: "26_35", label: "26 à 35 ans", min: 26, max: 35 },
  { code: "36_45", label: "36 à 45 ans", min: 36, max: 45 },
  { code: "46_60", label: "46 à 60 ans", min: 46, max: 60 },
  { code: "OVER_60", label: "Plus de 60 ans", min: 61, max: Infinity },
] as const;

export type AgeBracketCode = (typeof AGE_BRACKETS)[number]["code"] | "UNKNOWN";

export const UNKNOWN_AGE_LABEL = "Âge non renseigné";

export const AGE_BRACKET_CODES: AgeBracketCode[] = [...AGE_BRACKETS.map((b) => b.code), "UNKNOWN"];

export function ageBracketLabel(code: AgeBracketCode): string {
  return AGE_BRACKETS.find((b) => b.code === code)?.label ?? UNKNOWN_AGE_LABEL;
}

/**
 * Tranche d'âge au moment d'une crise, à partir de l'année de naissance seule :
 * âge = année de la crise - année de naissance (à un an près, la date exacte n'est
 * volontairement pas demandée). Sans année, ou avec une crise antérieure à la
 * naissance, la tranche est « non renseignée ».
 */
export function ageBracketAt(birthYear: number | null, occurrenceYear: number): AgeBracketCode {
  if (birthYear === null) return "UNKNOWN";
  const age = occurrenceYear - birthYear;
  if (age < 0) return "UNKNOWN";
  return AGE_BRACKETS.find((b) => age >= b.min && age <= b.max)?.code ?? "UNKNOWN";
}

export const PERIODS = [
  { code: "all", label: "Depuis le début" },
  { code: "12m", label: "12 derniers mois" },
  { code: "30d", label: "30 derniers jours" },
] as const;

export type PeriodCode = (typeof PERIODS)[number]["code"];

// Libellé des catégories masquées regroupées
export const GROUPED_LABEL = "Autres (petits effectifs regroupés)";
