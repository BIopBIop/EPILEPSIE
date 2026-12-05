import { describe, expect, it } from "vitest";
import { protectDistribution, protectSeries, splitCells, type Cell } from "@/features/community-stats/anonymize";

// Utilisateurs numérotés de `from` à `from + count - 1`
const users = (count: number, from = 0) => new Set(Array.from({ length: count }, (_, i) => from + i));
// `count` éléments distincts (numéros uniques dans tout le fichier) concernant les utilisateurs `u`
let next = 0;
const ids = (count: number) => new Set(Array.from({ length: count }, () => next++));
const cell = (code: string, count: number, u: Set<number>): Cell => ({ code, label: code, members: ids(count), users: u });

describe("protectDistribution", () => {
  it("affiche les catégories d'au moins 10 personnes, triées par fréquence", () => {
    const result = protectDistribution([cell("A", 30, users(10)), cell("B", 50, users(12, 10))], 80);
    expect(result).toEqual({
      base: 80,
      items: [
        { code: "B", label: "B", count: 50 },
        { code: "A", label: "A", count: 30 },
      ],
      grouped: null,
    });
  });

  it("regroupe les petites catégories quand, réunies, elles concernent au moins 10 personnes", () => {
    const result = protectDistribution(
      [cell("A", 40, users(15)), cell("B", 6, users(5, 15)), cell("C", 7, users(6, 20))],
      53,
    );
    expect(result.items.map((i) => i.code)).toEqual(["A"]);
    expect(result.grouped).toBe(13);
  });

  it("masque aussi la plus petite catégorie visible si les masquées réunies restent sous le seuil", () => {
    // C (3 personnes) seule masquée serait déduite par différence : B est masquée avec elle
    const result = protectDistribution(
      [cell("A", 60, users(20)), cell("B", 15, users(10, 20)), cell("C", 4, users(3, 30))],
      79,
    );
    expect(result.items.map((i) => i.code)).toEqual(["A"]);
    expect(result.grouped).toBe(19);
  });

  it("masque tout quand même le regroupement ne suffit pas", () => {
    const result = protectDistribution([cell("A", 5, users(4)), cell("B", 3, users(3, 4))], 8);
    expect(result.items).toEqual([]);
    expect(result.grouped).toBeNull();
  });

  it("compte les personnes distinctes du regroupement, pas la somme des catégories", () => {
    // Les mêmes 6 personnes dans B et C : le regroupement n'atteint pas 10 personnes
    const same = users(6, 50);
    const { visible, hidden, groupSafe } = splitCells([cell("A", 40, users(12)), cell("B", 6, same), cell("C", 6, same)]);
    expect(groupSafe).toBe(true);
    expect(visible).toEqual([]);
    expect(hidden.map((c) => c.code).sort()).toEqual(["A", "B", "C"]);
  });

  it("compte une seule fois un élément présent dans plusieurs catégories regroupées", () => {
    // Mêmes 12 crises associées à deux facteurs masqués : le regroupement vaut 12, pas 24
    const shared = ids(12);
    const result = protectDistribution(
      [
        cell("A", 40, users(15)),
        { code: "B", label: "B", members: shared, users: users(6, 20) },
        { code: "C", label: "C", members: shared, users: users(6, 26) },
      ],
      52,
    );
    expect(result.grouped).toBe(12);
  });

  it("ignore les catégories vides", () => {
    const result = protectDistribution([cell("A", 20, users(10)), cell("B", 0, new Set())], 20);
    expect(result.items.map((i) => i.code)).toEqual(["A"]);
    expect(result.grouped).toBeNull();
  });
});

describe("protectSeries", () => {
  it("garde l'ordre, laisse les zéros et masque les petites valeurs avec leur complément", () => {
    const series = protectSeries([
      cell("2026-01", 30, users(12)),
      cell("2026-02", 0, new Set()),
      cell("2026-03", 2, users(2, 20)),
      cell("2026-04", 25, users(11, 30)),
    ]);
    // Mars masqué, et le plus petit mois visible avec lui (janvier ou avril)
    expect(series[1]).toBe(0);
    expect(series[2]).toBeNull();
    expect(series.filter((v) => v === null)).toHaveLength(2);
  });
});
