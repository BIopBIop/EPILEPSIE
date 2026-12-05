import { MIN_USERS } from "@/features/community-stats/options";
import type { Distribution } from "@/features/community-stats/types";

// Règles d'anonymisation des statistiques globales (fonctions pures).
//
// 1. Masquage primaire : une catégorie concernant moins de `minUsers` utilisateurs distincts
//    n'est pas affichée.
// 2. Masquage secondaire : si les catégories masquées réunies concernent elles aussi moins de
//    `minUsers` utilisateurs, la plus petite catégorie visible est masquée à son tour, et ainsi
//    de suite. Sans cela, total - catégories visibles = valeur masquée (déduction par différence).
//
// Les utilisateurs sont des numéros attribués pendant le calcul : jamais des identifiants.

export type Cell = {
  code: string;
  label: string;
  // Éléments comptés (numéros de crises ou d'utilisateurs) : la valeur affichée est leur nombre
  members: ReadonlySet<number>;
  // Utilisateurs distincts concernés par la catégorie
  users: ReadonlySet<number>;
};

function union(sets: ReadonlySet<number>[]): number {
  const all = new Set<number>();
  for (const set of sets) for (const value of set) all.add(value);
  return all.size;
}

const unionSize = (cells: Cell[]) => union(cells.map((cell) => cell.users));

// Plus petit d'abord : moins d'utilisateurs, puis moins de crises
function bySmallest(a: Cell, b: Cell): number {
  return a.users.size - b.users.size || a.members.size - b.members.size;
}

/**
 * Sépare les cellules visibles et masquées (masquage primaire puis secondaire).
 * `groupSafe` est vrai si les masquées réunies concernent au moins `minUsers` utilisateurs :
 * leur total peut alors être affiché sous un libellé « regroupé ».
 */
export function splitCells(cells: Cell[], minUsers = MIN_USERS) {
  const present = cells.filter((cell) => cell.users.size > 0);
  const visible = present.filter((cell) => cell.users.size >= minUsers).sort(bySmallest);
  const hidden = present.filter((cell) => cell.users.size < minUsers);

  while (hidden.length > 0 && unionSize(hidden) < minUsers && visible.length > 0) {
    hidden.push(visible.shift()!);
  }

  return { visible, hidden, groupSafe: hidden.length > 0 && unionSize(hidden) >= minUsers };
}

/**
 * Répartition publiable : catégories suffisantes, triées par fréquence, et masquées regroupées.
 * Le regroupement compte les éléments distincts : une crise associée à deux facteurs masqués
 * n'y compte qu'une fois (il ne peut donc pas dépasser la base).
 */
export function protectDistribution(cells: Cell[], base: number, minUsers = MIN_USERS): Distribution {
  const { visible, hidden, groupSafe } = splitCells(cells, minUsers);
  return {
    base,
    items: visible
      .map(({ code, label, members }) => ({ code, label, count: members.size }))
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "fr")),
    grouped: groupSafe ? union(hidden.map((cell) => cell.members)) : null,
  };
}

/** Série temporelle publiable : même règle, une valeur masquée devient null (ordre conservé). */
export function protectSeries(cells: Cell[], minUsers = MIN_USERS): (number | null)[] {
  const { hidden } = splitCells(cells, minUsers);
  const hiddenCodes = new Set(hidden.map((cell) => cell.code));
  return cells.map((cell) => (cell.users.size === 0 ? 0 : hiddenCodes.has(cell.code) ? null : cell.members.size));
}
