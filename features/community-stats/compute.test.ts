import { describe, expect, it } from "vitest";
import type { SeizureTriggerCode, SeizureTypeCode } from "@/features/calendar/options";
import { allowedFilters, computeCommunityStats } from "@/features/community-stats/compute";
import type { Participant, ParticipantSeizure } from "@/features/community-stats/types";

const NOW = new Date("2026-12-05T12:00:00Z");
const DAY = 86_400_000;

function seizure(
  daysAgo: number,
  type: SeizureTypeCode = "FOCAL",
  triggers: SeizureTriggerCode[] = [],
): ParticipantSeizure {
  return { occurredAt: new Date(NOW.getTime() - daysAgo * DAY), timeZone: "Europe/Paris", type, triggers };
}

function participant(seizures: ParticipantSeizure[], extra: Partial<Participant> = {}): Participant {
  return { birthYear: null, medicationNames: [], seizures, ...extra };
}

// `n` participants identiques
function many(n: number, build: (i: number) => Participant): Participant[] {
  return Array.from({ length: n }, (_, i) => build(i));
}

function compute(participants: Participant[], registeredUsers = participants.length + 5) {
  return computeCommunityStats({ registeredUsers, participants }, NOW);
}

describe("statistiques générales", () => {
  it("compte les inscrits, les participants, toutes les crises et celles des 30 derniers jours", () => {
    // 12 personnes : 2 crises récentes (5 et 20 jours) et 1 ancienne (200 jours)
    const stats = compute(many(12, () => participant([seizure(5), seizure(20), seizure(200)])), 40);
    expect(stats.registeredUsers).toBe(40);
    expect(stats.contributors).toBe(12);
    expect(stats.views["all|all|all"]?.seizures).toBe(36);
    expect(stats.views["30d|all|all"]?.seizures).toBe(24);
    expect(stats.views["12m|all|all"]?.seizures).toBe(36);
  });

  it("ignore les crises datées dans le futur", () => {
    const stats = compute(many(10, () => participant([seizure(3), seizure(-10)])));
    expect(stats.views["all|all|all"]?.seizures).toBe(10);
  });

  it("ne publie que les compteurs d'utilisateurs sous 10 participants", () => {
    const stats = compute(many(9, () => participant([seizure(1)])));
    expect(stats.contributors).toBe(9);
    expect(stats.views).toEqual({});
    expect(stats.treatments).toBeNull();
  });

  it("produit l'évolution mensuelle sur 12 mois, mois courant inclus", () => {
    const stats = compute(many(10, () => participant([seizure(0), seizure(40)])));
    const monthly = stats.views["all|all|all"]!.monthly!;
    expect(monthly).toHaveLength(12);
    expect(monthly.at(-1)).toEqual({ month: "2026-12", count: 10 });
    expect(monthly.at(-3)).toEqual({ month: "2026-10", count: 10 });
    expect(monthly.find((p) => p.month === "2026-11")?.count).toBe(0);
    // Pas d'évolution pour une période restreinte
    expect(stats.views["30d|all|all"]?.monthly).toBeNull();
  });
});

describe("types de crises", () => {
  it("répartit les crises par type et regroupe les types trop rares", () => {
    const stats = compute([
      ...many(10, () => participant([seizure(1, "ABSENCE"), seizure(2, "ABSENCE")])),
      ...many(10, () => participant([seizure(3, "FOCAL")])),
      // 3 personnes seulement pour les myoclonies : masquées avec le plus petit type visible
      ...many(3, () => participant([seizure(4, "MYOCLONIC")])),
    ]);
    const byType = stats.views["all|all|all"]!.byType;
    expect(byType.base).toBe(33);
    expect(byType.items).toEqual([{ code: "ABSENCE", label: "Absence", count: 20 }]);
    expect(byType.grouped).toBe(13);
  });

  it("calcule la répartition par trimestre (4 derniers trimestres)", () => {
    const stats = compute(many(10, () => participant([seizure(1, "FOCAL"), seizure(100, "ABSENCE")])));
    const quarters = stats.views["all|all|all"]!.typesByQuarter!;
    expect(quarters.map((q) => q.quarter)).toEqual(["2026-T1", "2026-T2", "2026-T3", "2026-T4"]);
    expect(quarters[3].distribution?.items).toEqual([{ code: "FOCAL", label: "Crise focale", count: 10 }]);
    expect(quarters[2].distribution?.items).toEqual([{ code: "ABSENCE", label: "Absence", count: 10 }]);
    expect(quarters[0].distribution).toBeNull();
  });
});

describe("tranches d'âge", () => {
  it("classe chaque crise selon l'âge au moment de la crise", () => {
    const stats = compute([
      // Nés en 2010 : 16 ans en 2026 et 11 ans en 2021
      ...many(10, () => participant([seizure(10), seizure(5 * 365)], { birthYear: 2010 })),
      ...many(10, () => participant([seizure(10)], { birthYear: 1990 })),
    ]);
    const byAge = stats.views["all|all|all"]!.byAge;
    expect(Object.fromEntries(byAge.items.map((i) => [i.code, i.count]))).toEqual({
      "12_17": 10,
      UNDER_12: 10,
      "36_45": 10,
    });
    expect(stats.views["all|12_17|all"]?.seizures).toBe(10);
  });

  it("compte « Âge non renseigné » sans année de naissance", () => {
    const stats = compute(many(10, () => participant([seizure(1)])));
    expect(stats.views["all|all|all"]!.byAge.items).toEqual([{ code: "UNKNOWN", label: "Âge non renseigné", count: 10 }]);
  });
});

describe("facteurs déclencheurs", () => {
  it("compte chaque facteur d'une crise et « Aucun identifié » pour une crise sans facteur", () => {
    const stats = compute(
      many(10, () => participant([seizure(1, "FOCAL", ["STRESS", "FATIGUE"]), seizure(2, "ABSENCE", [])])),
    );
    const byTrigger = stats.views["all|all|all"]!.byTrigger;
    expect(byTrigger.base).toBe(20);
    expect(Object.fromEntries(byTrigger.items.map((i) => [i.code, i.count]))).toEqual({
      STRESS: 10,
      FATIGUE: 10,
      NONE: 10,
    });
  });

  it("compare les facteurs selon le type grâce au filtre de type", () => {
    const stats = compute(
      many(10, () => participant([seizure(1, "FOCAL", ["STRESS"]), seizure(2, "ABSENCE", ["FATIGUE"])])),
    );
    // Le complément (absences) concerne aussi 10 personnes : la vue est publiée
    expect(stats.views["all|all|FOCAL"]!.byTrigger.items).toEqual([{ code: "STRESS", label: "Stress", count: 10 }]);
  });
});

describe("traitements", () => {
  it("regroupe les écritures d'un même médicament et compte les personnes, pas les lignes", () => {
    const stats = compute([
      ...many(10, () => participant([], { medicationNames: ["Keppra 500 mg", "levetiracetam 250mg"] })),
      ...many(10, () => participant([], { medicationNames: ["Lamictal", "Urbanyl"] })),
      ...many(10, () => participant([])),
    ]);
    const t = stats.treatments!;
    expect(t.withTreatment.items.map((i) => [i.code, i.count])).toEqual([
      ["WITH", 20],
      ["WITHOUT", 10],
    ]);
    expect(Object.fromEntries(t.byMedication.items.map((i) => [i.code, i.count]))).toEqual({
      levetiracetam: 10,
      lamotrigine: 10,
      clobazam: 10,
    });
    expect(t.byMedication.base).toBe(20);
    expect(Object.fromEntries(t.byCategory.items.map((i) => [i.code, i.count]))).toEqual({
      SV2A: 10,
      SODIUM: 10,
      BENZODIAZEPINE: 10,
    });
  });

  it("masque le détail quand les personnes avec traitement ne sont pas publiables", () => {
    const stats = compute([
      ...many(12, () => participant([], { medicationNames: ["Keppra"] })),
      ...many(3, () => participant([])),
    ]);
    // « Sans traitement » (3) est masqué, donc « avec » aussi : la base le révélerait
    expect(stats.treatments!.withTreatment.items).toEqual([]);
    expect(stats.treatments!.byMedication).toEqual({ base: 0, items: [], grouped: null });
  });
});

describe("anonymisation", () => {
  it("ne publie aucune donnée individuelle : ni année de naissance, ni nom de traitement saisi", () => {
    const stats = compute(
      many(10, (i) =>
        participant([seizure(i + 1, "FOCAL", ["OTHER"])], {
          birthYear: 1950 + i,
          medicationNames: [`Traitement-secret-${i}`],
        }),
      ),
    );
    const json = JSON.stringify(stats);
    expect(json).not.toMatch(/Traitement-secret|secret/i);
    expect(json).not.toMatch(/195\d/);
    expect(json).not.toMatch(/birthYear|userId|email|name"/);
  });

  it("désactive un filtre dont l'effectif est inférieur à 10 personnes", () => {
    const stats = compute([
      ...many(15, () => participant([seizure(1, "FOCAL")])),
      ...many(4, () => participant([seizure(1, "ABSENCE")])),
    ]);
    expect(stats.views["all|all|ABSENCE"]).toBeNull();
  });

  it("désactive un filtre dont le complément isolerait moins de 10 personnes", () => {
    // 12 personnes avec des crises focales, dont 2 ont aussi des absences :
    // « tout » - « focales » = absences de 2 personnes -> la vue « focales » est refusée
    const stats = compute([
      ...many(10, () => participant([seizure(1, "FOCAL")])),
      ...many(2, () => participant([seizure(1, "FOCAL"), seizure(2, "ABSENCE")])),
    ]);
    expect(stats.views["all|all|all"]).not.toBeNull();
    expect(stats.views["all|all|FOCAL"]).toBeNull();
  });

  it("ne publie jamais de vue croisant l'âge et le type", () => {
    for (const filters of allowedFilters()) {
      expect(filters.age === "all" || filters.type === "all").toBe(true);
    }
    const stats = compute(many(10, () => participant([seizure(1)], { birthYear: 1990 })));
    expect(Object.keys(stats.views).every((key) => key.split("|")[1] === "all" || key.endsWith("|all"))).toBe(true);
  });

  it("chaque valeur affichée d'une répartition concerne au moins 10 personnes", () => {
    // 10 personnes qui partagent 5 types, chaque type tenu par 2 personnes : tout est masqué
    const types: SeizureTypeCode[] = ["ABSENCE", "FOCAL", "MYOCLONIC", "TONIC_CLONIC", "OTHER"];
    const stats = compute(many(10, (i) => participant([seizure(1, types[i % 5])])));
    const byType = stats.views["all|all|all"]!.byType;
    expect(byType.items).toEqual([]);
    expect(byType.grouped).toBe(10);
  });
});
