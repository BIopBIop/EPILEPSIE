import {
  NO_TRIGGER_LABEL,
  SEIZURE_TRIGGERS,
  SEIZURE_TRIGGER_LABELS,
  SEIZURE_TYPES,
  SEIZURE_TYPE_LABELS,
  type SeizureTriggerCode,
  type SeizureTypeCode,
} from "@/features/calendar/options";
import { protectDistribution, protectSeries, type Cell } from "@/features/community-stats/anonymize";
import {
  MEDICATION_CATEGORIES,
  normalizeMedication,
  type MedicationCategory,
} from "@/features/community-stats/medication-catalog";
import {
  AGE_BRACKET_CODES,
  MIN_USERS,
  PERIODS,
  ageBracketAt,
  ageBracketLabel,
  type AgeBracketCode,
  type PeriodCode,
} from "@/features/community-stats/options";
import type {
  AgeFilter,
  CommunityStatsInput,
  CommunityStatsSnapshot,
  Distribution,
  QuarterDistribution,
  TreatmentStats,
  TypeFilter,
  ViewKey,
  ViewStats,
} from "@/features/community-stats/types";
import { DEFAULT_TIME_ZONE, localDateTime } from "@/lib/time-zone";

// Calcul des statistiques globales (fonction pure, sans accès à la base).
// Toute valeur produite passe par protectDistribution ou protectSeries (anonymize.ts).

const DAY_MS = 86_400_000;
const PERIOD_DAYS: Record<PeriodCode, number | null> = { all: null, "12m": 365, "30d": 30 };
const MONTHS_SHOWN = 12;
const QUARTERS_SHOWN = 4;

// Crise préparée pour le calcul : `user` est la position du participant dans la liste
type Row = {
  id: number; // numéro de la crise dans le calcul
  user: number;
  time: number;
  type: SeizureTypeCode;
  triggers: SeizureTriggerCode[];
  age: AgeBracketCode;
  month: string; // AAAA-MM local
  quarter: string; // AAAA-T1 local
};

function quarterOf(month: string): string {
  const [year, m] = month.split("-").map(Number);
  return `${year}-T${Math.ceil(m / 3)}`;
}

// Les `count` derniers mois (mois courant inclus), du plus ancien au plus récent
function lastMonths(now: Date, count: number): string[] {
  const [year, month] = localDateTime(now, DEFAULT_TIME_ZONE).date.split("-").map(Number);
  const result: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(year, month - 1 - i, 1));
    result.push(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`);
  }
  return result;
}

function lastQuarters(now: Date, count: number): string[] {
  const months = lastMonths(now, count * 3);
  return [...new Set(months.map(quarterOf))].slice(-count);
}

function distinctUsers(rows: Row[]): Set<number> {
  return new Set(rows.map((row) => row.user));
}

// Une cellule par code, crises comptées et utilisateurs distincts
function cellsBy<C extends string>(
  rows: Row[],
  codes: readonly C[],
  label: (code: C) => string,
  codesOf: (row: Row) => readonly C[],
): Cell[] {
  const cells = new Map<C, { members: Set<number>; users: Set<number> }>();
  for (const code of codes) cells.set(code, { members: new Set(), users: new Set() });
  for (const row of rows) {
    for (const code of codesOf(row)) {
      const cell = cells.get(code)!;
      cell.members.add(row.id);
      cell.users.add(row.user);
    }
  }
  return codes.map((code) => ({ code, label: label(code), ...cells.get(code)! }));
}

const TRIGGER_CODES = [...SEIZURE_TRIGGERS, "NONE"] as const;
type TriggerCell = (typeof TRIGGER_CODES)[number];

function typeDistribution(rows: Row[]): Distribution {
  return protectDistribution(
    cellsBy(rows, SEIZURE_TYPES, (c) => SEIZURE_TYPE_LABELS[c], (row) => [row.type]),
    rows.length,
  );
}

// Une crise avec plusieurs déclencheurs compte pour chacun, sans déclencheur pour « Aucun identifié »
function triggerDistribution(rows: Row[]): Distribution {
  return protectDistribution(
    cellsBy<TriggerCell>(
      rows,
      TRIGGER_CODES,
      (c) => (c === "NONE" ? NO_TRIGGER_LABEL : SEIZURE_TRIGGER_LABELS[c]),
      (row) => (row.triggers.length === 0 ? ["NONE"] : row.triggers),
    ),
    rows.length,
  );
}

function ageDistribution(rows: Row[]): Distribution {
  return protectDistribution(cellsBy(rows, AGE_BRACKET_CODES, ageBracketLabel, (row) => [row.age]), rows.length);
}

function byQuarter(rows: Row[], quarters: string[], build: (rows: Row[]) => Distribution): QuarterDistribution[] {
  return quarters.map((quarter) => {
    const inQuarter = rows.filter((row) => row.quarter === quarter);
    return {
      quarter,
      distribution: distinctUsers(inQuarter).size >= MIN_USERS ? build(inQuarter) : null,
    };
  });
}

type Filters = { period: PeriodCode; age: AgeFilter; type: TypeFilter };

export function viewKey({ period, age, type }: Filters): ViewKey {
  return `${period}|${age}|${type}`;
}

/**
 * Combinaisons de filtres publiées : une période, et au plus UN filtre parmi l'âge et le type.
 * Croiser l'âge et le type isolerait trop vite une personne (empêche les recoupements).
 */
export function allowedFilters(): Filters[] {
  const result: Filters[] = [];
  for (const { code: period } of PERIODS) {
    result.push({ period, age: "all", type: "all" });
    for (const age of AGE_BRACKET_CODES) result.push({ period, age, type: "all" });
    for (const type of SEIZURE_TYPES) result.push({ period, age: "all", type });
  }
  return result;
}

// Vues « parentes » : le même filtre avec une dimension remise à « tout »
function parents(filters: Filters): Filters[] {
  const result: Filters[] = [];
  if (filters.period !== "all") result.push({ ...filters, period: "all" });
  if (filters.age !== "all") result.push({ ...filters, age: "all" });
  if (filters.type !== "all") result.push({ ...filters, type: "all" });
  return result;
}

function treatmentStats(input: CommunityStatsInput): TreatmentStats {
  const byMedication = new Map<string, { label: string; users: Set<number> }>();
  const byCategory = new Map<MedicationCategory, Set<number>>();
  const treated = new Set<number>();
  const untreated = new Set<number>();

  input.participants.forEach((participant, user) => {
    if (participant.medicationNames.length === 0) {
      untreated.add(user);
      return;
    }
    treated.add(user);
    // Un même médicament saisi deux fois (deux dosages) ne compte qu'une fois par personne
    for (const name of participant.medicationNames) {
      const medication = normalizeMedication(name);
      const entry = byMedication.get(medication.code) ?? { label: medication.label, users: new Set<number>() };
      entry.users.add(user);
      byMedication.set(medication.code, entry);
      const category = byCategory.get(medication.category) ?? new Set<number>();
      category.add(user);
      byCategory.set(medication.category, category);
    }
  });

  const withTreatment = protectDistribution(
    [
      { code: "WITH", label: "Au moins un traitement en cours renseigné", members: treated, users: treated },
      { code: "WITHOUT", label: "Aucun traitement en cours renseigné", members: untreated, users: untreated },
    ],
    input.participants.length,
  );

  // Sans effectif « avec traitement » publiable, la base des pourcentages le révélerait
  const treatedVisible = withTreatment.items.some((item) => item.code === "WITH");
  const empty: Distribution = { base: 0, items: [], grouped: null };

  return {
    withTreatment,
    byMedication: treatedVisible
      ? protectDistribution(
          [...byMedication].map(([code, { label, users }]) => ({ code, label, members: users, users })),
          treated.size,
        )
      : empty,
    byCategory: treatedVisible
      ? protectDistribution(
          [...byCategory].map(([code, users]) => ({
            code,
            label: MEDICATION_CATEGORIES[code],
            members: users,
            users,
          })),
          treated.size,
        )
      : empty,
  };
}

export function computeCommunityStats(input: CommunityStatsInput, now = new Date()): CommunityStatsSnapshot {
  const snapshot: CommunityStatsSnapshot = {
    version: 1,
    computedAt: now.toISOString(),
    minUsers: MIN_USERS,
    registeredUsers: input.registeredUsers,
    contributors: input.participants.length,
    treatments: null,
    views: {},
  };
  // Trop peu de participants : seuls les deux compteurs d'utilisateurs sont publiés
  if (input.participants.length < MIN_USERS) return snapshot;

  // Les crises datées dans le futur (erreur de saisie) sont ignorées
  const rows: Row[] = input.participants
    .flatMap((participant, user) =>
      participant.seizures
        .filter((s) => s.occurredAt.getTime() <= now.getTime())
        .map((s) => ({ participant, user, s })),
    )
    .map(({ participant, user, s }, id) => {
      const date = localDateTime(s.occurredAt, s.timeZone).date;
      const month = date.slice(0, 7);
      return {
        id,
        user,
        time: s.occurredAt.getTime(),
        type: s.type,
        triggers: s.triggers,
        age: ageBracketAt(participant.birthYear, Number(date.slice(0, 4))),
        month,
        quarter: quarterOf(month),
      };
    });

  const select = ({ period, age, type }: Filters): Row[] => {
    const days = PERIOD_DAYS[period];
    const from = days === null ? -Infinity : now.getTime() - days * DAY_MS;
    return rows.filter(
      (row) => row.time >= from && (age === "all" || row.age === age) && (type === "all" || row.type === type),
    );
  };

  const months = lastMonths(now, MONTHS_SHOWN);
  const quarters = lastQuarters(now, QUARTERS_SHOWN);

  for (const filters of allowedFilters()) {
    const selected = select(filters);
    const users = distinctUsers(selected).size;

    // Complément : la différence avec une vue parente ne doit pas isoler moins de MIN_USERS personnes
    const complementSafe = parents(filters).every((parent) => {
      const kept = new Set(selected);
      const rest = distinctUsers(select(parent).filter((row) => !kept.has(row))).size;
      return rest === 0 || rest >= MIN_USERS;
    });

    if (users < MIN_USERS || !complementSafe) {
      snapshot.views[viewKey(filters)] = null;
      continue;
    }

    const isAllTime = filters.period === "all";
    const monthly = isAllTime
      ? protectSeries(
          months.map((month) => {
            const inMonth = selected.filter((row) => row.month === month);
            return { code: month, label: month, members: new Set(inMonth.map((row) => row.id)), users: distinctUsers(inMonth) };
          }),
        ).map((count, i) => ({ month: months[i], count }))
      : null;

    const view: ViewStats = {
      users,
      seizures: selected.length,
      byType: typeDistribution(selected),
      byTrigger: triggerDistribution(selected),
      byAge: ageDistribution(selected),
      monthly,
      typesByQuarter: isAllTime ? byQuarter(selected, quarters, typeDistribution) : null,
      triggersByQuarter: isAllTime ? byQuarter(selected, quarters, triggerDistribution) : null,
    };
    snapshot.views[viewKey(filters)] = view;
  }

  snapshot.treatments = treatmentStats(input);
  return snapshot;
}
