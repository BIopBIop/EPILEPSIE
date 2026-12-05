import { SEIZURE_TYPES } from "@/features/calendar/options";
import { AGE_BRACKET_CODES, PERIODS, type PeriodCode } from "@/features/community-stats/options";
import type { AgeFilter, TypeFilter } from "@/features/community-stats/types";

// Lecture des filtres de la page publique depuis l'URL (?periode=12m&age=18_25).
// Toute valeur inconnue revient à « tout » : l'URL ne peut demander qu'une vue publiée.

export type PageFilters = { period: PeriodCode; age: AgeFilter; type: TypeFilter; conflict: boolean };

function single(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function parseFilters(params: Record<string, string | string[] | undefined>): PageFilters {
  const periodParam = single(params.periode);
  const ageParam = single(params.age);
  const typeParam = single(params.type);

  const period = PERIODS.find((p) => p.code === periodParam)?.code ?? "all";
  const age: AgeFilter = AGE_BRACKET_CODES.find((code) => code === ageParam) ?? "all";
  const type: TypeFilter = SEIZURE_TYPES.find((code) => code === typeParam) ?? "all";

  // Un seul filtre à la fois entre l'âge et le type : croiser les deux isolerait trop vite
  // une personne. L'âge est conservé, le type ignoré, et la page l'explique.
  const conflict = age !== "all" && type !== "all";
  return { period, age, type: conflict ? "all" : type, conflict };
}
