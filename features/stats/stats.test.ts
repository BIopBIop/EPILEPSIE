import { describe, expect, it } from "vitest";
import { fakeSeizure as make } from "@/features/calendar/fixtures";
import { computeStats, countByTrigger, countByType, monthlyCounts } from "@/features/stats/stats";

// 26 novembre 2026, heure locale
const TODAY = new Date(2026, 10, 26);

describe("monthlyCounts", () => {
  it("renvoie un tableau vide sans crise", () => {
    expect(monthlyCounts([])).toEqual([]);
  });

  it("inclut les mois sans crise entre la première et la dernière", () => {
    const list = [
      make({ date: "2026-09-05" }),
      make({ date: "2026-09-20" }),
      make({ date: "2026-11-02" }),
    ];
    expect(monthlyCounts(list)).toEqual([
      ["2026-09", 2],
      ["2026-10", 0],
      ["2026-11", 1],
    ]);
  });

  it("gère le changement d'année", () => {
    const list = [make({ date: "2026-12-30" }), make({ date: "2027-01-02" })];
    expect(monthlyCounts(list)).toEqual([
      ["2026-12", 1],
      ["2027-01", 1],
    ]);
  });
});

describe("computeStats", () => {
  it("gère une liste vide", () => {
    const stats = computeStats([], TODAY);
    expect(stats.total).toBe(0);
    expect(stats.averageDurationSeconds).toBeNull();
    expect(stats.daysSinceLast).toBeNull();
    expect(stats.lastDate).toBeNull();
  });

  it("trie les types par fréquence décroissante", () => {
    const stats = computeStats(
      [make({ type: "MYOCLONIC" }), make({ type: "ABSENCE" }), make({ type: "ABSENCE" })],
      TODAY,
    );
    expect(stats.byType).toEqual([
      ["Absence", 2],
      ["Myoclonie", 1],
    ]);
  });

  it("calcule la durée moyenne en ignorant les durées non précisées", () => {
    const stats = computeStats(
      [
        make({ durationSeconds: 30 }),
        make({ durationSeconds: 90 }),
        make({ durationSeconds: null }),
      ],
      TODAY,
    );
    expect(stats.averageDurationSeconds).toBe(60);
    expect(stats.durationsUsed).toBe(2);
  });

  it("compte les déclencheurs de chaque crise, « Aucun identifié » pour une liste vide", () => {
    const stats = computeStats(
      [make({ triggers: ["FATIGUE", "STRESS"] }), make({ triggers: ["STRESS"] }), make({ triggers: [] })],
      TODAY,
    );
    expect(stats.byTrigger).toEqual([
      ["Stress", 2],
      ["Fatigue", 1],
      ["Aucun identifié", 1],
    ]);
  });

  it("prend la crise la plus récente en temps réel comme dernière crise", () => {
    // Le 22/11 à 23:30 à New York est le 23/11 à 05:30 à Paris : plus récent que 03:00 à Paris
    const stats = computeStats(
      [
        make({ date: "2026-11-22", time: "23:30", timeZone: "America/New_York" }),
        make({ date: "2026-11-23", time: "03:00" }),
      ],
      TODAY,
    );
    expect(stats.lastDate).toBe("2026-11-22");
  });

  it("calcule les jours depuis la dernière crise", () => {
    const stats = computeStats(
      [make({ date: "2026-11-10" }), make({ date: "2026-11-22" })],
      TODAY,
    );
    expect(stats.lastDate).toBe("2026-11-22");
    expect(stats.daysSinceLast).toBe(4);
  });

  it("renvoie 0 jour pour une crise du jour", () => {
    expect(computeStats([make({ date: "2026-11-26" })], TODAY).daysSinceLast).toBe(0);
  });

  it("ignore les crises futures pour la dernière crise", () => {
    const stats = computeStats(
      [make({ date: "2026-11-20" }), make({ date: "2026-12-15" })],
      TODAY,
    );
    expect(stats.lastDate).toBe("2026-11-20");
    expect(stats.daysSinceLast).toBe(6);
  });

  it("compte les crises sur les 6 derniers mois", () => {
    const stats = computeStats(
      [make({ date: "2026-06-03" }), make({ date: "2026-11-01" }), make({ date: "2026-11-02" })],
      TODAY,
    );
    expect(stats.perMonth).toHaveLength(6);
    expect(stats.perMonth[0]).toEqual({ key: "2026-06", count: 1 });
    expect(stats.perMonth[5]).toEqual({ key: "2026-11", count: 2 });
  });
});

describe("countByType et countByTrigger", () => {
  it("comptent en libellés français, du plus fréquent au moins fréquent", () => {
    const list = [
      make({ type: "ABSENCE", triggers: ["STRESS"] }),
      make({ type: "FOCAL", triggers: ["STRESS"] }),
      make({ type: "ABSENCE", triggers: ["FATIGUE"] }),
      make({ type: "ABSENCE", triggers: ["FATIGUE", "STRESS"] }),
    ];
    expect(countByType(list)).toEqual([
      ["Absence", 3],
      ["Crise focale", 1],
    ]);
    expect(countByTrigger(list)).toEqual([
      ["Stress", 3],
      ["Fatigue", 2],
    ]);
  });

  it("renvoient une liste vide pour aucune crise", () => {
    expect(countByType([])).toEqual([]);
    expect(countByTrigger([])).toEqual([]);
  });
});
